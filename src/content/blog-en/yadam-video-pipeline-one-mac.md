---
title: 'A video pipeline on one Mac: from script to upload'
description: One Mac Studio builds hour-long folk tale narration videos in 21 steps.
  Approval files, atomic writes, 240p review, a launchd queue with locks, and fewer
  human checks.
pubDate: '2026-11-30'
tags:
- video automation pipeline
- Dagster
- launchd
- flock
- atomic write
- claude -p
- YouTube automation
- folk tale narration channel
heroImage: ../blog/yadam-video-pipeline-one-mac/yadam-pipeline-cover-en.jpg
heroImages:
- ../blog/yadam-video-pipeline-one-mac/yadam-pipeline-cover-en-16x9.jpg
- ../blog/yadam-video-pipeline-one-mac/yadam-pipeline-cover-en-4x3.jpg
- ../blog/yadam-video-pipeline-one-mac/yadam-pipeline-cover-en-1x1.jpg
---

> I am building a channel in code that narrates yadam (Korean folk tales) for listeners in their 60s to 80s who leave it playing in the background. How I picked the voice is in [Comparing 8 free TTS engines](/en/blog/yadam-02-free-tts-pick/), and my test of a local video model is in [Wan2.2 on a Mac Studio](/en/blog/wan22-mac-studio-mlx/).

In early November I decided to make videos where an hour of narration plays over a few dozen pictures. The goal was for one Mac Studio (M2 Max 32GB) to handle the script, narration, pictures, render, thumbnail, and upload. This post is the skeleton of that pipeline, and the order in which I took human hands out of it over three weeks.

## Rules I set before the code

From November 5 to 7 I pulled public video data from similar narration channels with yt-dlp and turned it into numbers. I took the titles of 336 recent videos from 14 channels and split them by performance within each channel. Titles of the videos that did well contained words about sleep more than twice as often as the ones that did not (21% vs 9%). I read that as a sign that this genre is closer to something you leave on and listen to than something you watch.

So I fixed three rules for the pipeline first. The audience is people in their 60s to 80s. Each episode finishes one story and is not split into parts. There is no preview of the next episode. Someone who arrives from a recommendation should be able to play any episode and understand it on its own. The target age and the one-episode rule are written into the topic scoring and the per-chapter script prompts. I do not have to repeat them for each episode.

## 9 stages, 21 assets

The pipeline is 21 Dagster assets. I grouped them into 9 stages so they are easier to read on screen. In order: topic, script, narration, hook audio (the opening hook segment), pictures, hook visuals, animation, review cut, and final render and publish.

![The 9 stages and 21 assets, and the four places where a human checked at first](<../blog/yadam-video-pipeline-one-mac/yadam-pipeline-flow-en.png>)

The LLM is not called through the API directly. It is called through `claude -p`, so it runs within the subscription limits. Permissions are limited with `--permission-mode dontAsk` and `--allowedTools` to Read, Write, and Edit in that episode's folder. No Bash and no web access. The source folk tale text is external material, so the prompt wraps it in `<data>` and says not to follow any instructions inside it.

## Never leave a half-written file

`claude -p` stops midway when it hits the limit. The Mac can also reboot in the middle of a render. If a half-written JSON is left behind, the next stage reads it as a valid result. So text and JSON writes go through this function.

```python
def write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    try:
        tmp.write_text(text, encoding="utf-8")
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)
```

It writes everything to a temp file, then swaps it in with `replace`. It is a rename within the same volume, so a reader sees either the old file or the new one. The TTS workers do the same thing: they write to `.tmp` and call `os.replace`. When the limit is hit, the time it lifts goes into `state/claude-paused-until`, and the work waits and then resumes.

## Approval files and hashes

At first there were four places where a human checked. When script review was still blocked after four revisions (`review`), picking the hook line audio (`hook`), the hook visuals (`hook_video`), and the full-episode review cut (`video_review`). Each check is a single file, `episodes/<episode>/approvals/<gate>.json`. If the file is missing, the next stage stops.

The approval file also records a hash of what I looked at. The render rebuilds the hash from the current shots, subtitles, pictures, code, and fps, compares it with the value in the approval file, and stops with `ApprovalMissing` if they differ. If one picture changes after approval, the old approval cannot be used. It is a file-level guarantee that what a human saw is what gets uploaded.

## Review at 240p, export at 1080p

I watched the review cuts by opening the storage folder over SMB, but 1080p stuttered too much to watch. Since November 8 the review cut is drawn by the same code at 426x240. The canvas, the subtitle text and band, the shake in px, and the particle size all scale down with the height.

The key was leaving resolution out of the approval hash. If I approve after watching 240p, that approval builds the 1080p version of the same content. The main render takes about 4 minutes at 240p and about 50 minutes at 1080p. If review finds something to fix, I only rerun the 4-minute one.

## Queue and locks

Until November 10 I connected the stages by hand. I built a shell chain per episode in `/tmp` and ran it, but running several episodes at once made the Mac lag. So I built a queue.

launchd calls `queue.py tick` every 3 minutes. The tick finds the next stage for each episode and starts it if the resource that stage uses is free. The resources are narration TTS, CPU (hook compositing and render), picture generation, animation, and upload. Each runs one at a time. LLM jobs can overlap up to two, and light jobs that finish quickly up to nine. When a stage finishes, the same process calls the next tick right away, and the 3-minute tick stays as a safety net. The tick itself is locked with `fcntl.flock` so two ticks cannot overlap and start the same job twice.

On failure it retries twice more, after 10 and 20 minutes. If the third try also fails, only that episode stops and the tail of the log goes on the board. Uploads are never retried. If only `upload.started` exists and there is no `upload.json`, it stops so a human can check Studio.

![Per-stage progress table on the queue board (as of 2026-11-28 10:06)](<../blog/yadam-video-pipeline-one-mac/yadam-queue-board-en.png>)

Later, when I brought in a local image model and also tested a local video model (Wan2.2), one more lock appeared. Muse and Grok still do most of the video work, and I barely use Wan2.2. But when it does run, a single 10-second clip uses up to 41GB of memory, and on a 32GB Mac it swaps even when running alone. So local model jobs take `state/heavy.lock` with `flock` and share time with render and TTS. Character loops are built ahead of time by a separate launchd job at 01:00 at night.

## Removing human checks one by one

Once the queue was running, the bottleneck was not the machine but my approvals. Episodes waited in line until an approval file showed up. From then on I turned the check points into automatic ones, one at a time.

| Date | What a human checked | What changed |
| --- | --- | --- |
| 11-12 | Picking the hook line audio candidate, hook visuals | Switched to a TTS that takes acting directions and auto-selects a take that passes gender and length checks; hook visuals auto-approved |
| 11-17 | Picking thumbnail and title | Candidates go into a YouTube A/B test and watch time decides |
| 11-20 | Topic order, hook and title rules | Decided on its own with reasons and only the result is reported. Video deletion, payments, and accounts still ask me |
| 11-26 | 240p full-episode review cut | Auto-approved. But it stops if the source that made the pictures or hook video differs a lot from the previous episode |

Only the case where script review is still blocked after four revisions still comes to me.

The last row was the one I was most careful about. If I do not watch the review cut, the pictures could suddenly switch to a different model and go up without me noticing. So `autoapprove.py` counts, for each picture, which source drew it, and compares the ratios with the episode right before. If any source's ratio shifts by more than 30 percentage points, or the source that made the hook video changes, it does not approve and writes to `state/flow-alerts.log`.

![Four hold records left on the day auto-approval was turned on. The log lines are in Korean; each says auto-approval was held, because the picture source ratio changed or the hook video source changed](<../blog/yadam-video-pipeline-one-mac/yadam-flow-alerts.png>)

On the first day it stopped four times. Twice it was the same episode, where pictures drawn by the local image model (local) made up 33% of the mix. The other two were because the source that made the hook video changed. I decided to accept local pictures as passing, and the next day I grouped the local model and the existing service under the same "default picture" source. Now it stops only when it moves to a different source such as Gemini, Flow, or Grok.

On November 22 I threw out 6 episodes made under the old rules and rebuilt them from the same topics under the new rules. It started by putting the six episodes back into the queue.

## What is left

The queue handles everything up to the upload. But deleting a video or making it private only happens on an instruction that names that video ID. Publish timing is also under test. I am comparing first-day impressions for scheduled publishing versus publishing immediately, and I will write up the results in the numbers post.
