---
title: 'Putting Jev, a Judgment-Only Model, in Three Places: Wiki Cleanup, Collection
  Filtering, and a Video Pipeline'
description: Jev writes no text, only picks, scores, or true/false. I put it in wiki
  cleanup, research filtering, and five video pipeline steps, and kept it out of trading.
pubDate: '2026-12-02'
tags:
- Jev
- TypeSafe
- judgment model
- classification model
- LLM routing
- duplicate detection
- Claude
- automation
heroImage: ../blog/jev-judgment-model-in-practice/jev-cover-en.jpg
heroImages:
- ../blog/jev-judgment-model-in-practice/jev-cover-en-16x9.jpg
- ../blog/jev-judgment-model-in-practice/jev-cover-en-4x3.jpg
- ../blog/jev-judgment-model-in-practice/jev-cover-en-1x1.jpg
---

My automation mixes steps that write and steps that choose. Summaries and scripts need writing. But deciding which page a note should merge into, whether to look at a video closely, or whether a folk tale is usable only needs one name or one number. Even so, for a long time I had Claude answer these in prose and then pulled JSON out of the text.

Since September I have been putting a judgment-only model called Jev on these choosing jobs. It now runs in three places, and in one more place I got as far as a test plan before dropping it. I will go through them in the order I added them.

## A model that does not write

Jev is a judgment-only model from TypeSafe. You give it a description of the situation and a question, and it answers in only three shapes: pick one of the options, a score on a scale I define, or the probability that something is true. A pick comes with a confidence value. It does not produce explanatory sentences, so there is nothing to extract, and it is fast. Wiki routing takes about 0.7 seconds per note.

## 1. Wiki cleanup: choose each note's page first

My vault (my Obsidian notes folder) collects research notes from YouTube, X, and Threads. Every Monday morning these notes are merged into wiki pages by topic. A Claude agent does the merging. There are many notes, so I wanted to run it in parallel, but if two agents edit the same page at the same time, one side's content gets lost.

So before merging, I had Jev pick the destination page for each note first (September 20). The options are the names of every existing wiki page plus one more: "new page needed". If I group notes that go to the same page, the groups never overlap, so they can run in parallel.

```python
choice = unicodedata.normalize("NFC", answer.get("choice") or "")
confidence = answer.get("confidence") or 0
# If confidence is low, don't force it into an existing page (a wrong merge is more expensive to undo)
return choice if choice in criteria and confidence >= 0.35 else NEW_PAGE
```

If confidence is low or the call fails, the note goes to "new page". For the new-page group, the agent picks a name and processes them in order. A new page that I merge later is easier to undo than a note mixed into the wrong page. Since the model only decides, I can send five calls at once.

One thing tripped me up here. Of 74 wiki pages, 21 had file names in macOS NFD (Unicode with Korean letters split into separate jamo). Jev and LLMs return names in NFC, so a direct comparison can't find the same page. I normalize everything to NFC before comparing.

## 2. Filter before collecting: depth and duplicates at once

When a research agent gets a video or post, it writes a long summary and analysis. It treated promo videos and topics I had already covered the same way. In fact, I ended up with seven similar YouTube notes about Jev alone.

So before analysis, I had the agent ask Jev two things at once (October 1). How deep to look (deep, light, skip), and whether a note on the same topic exists among the last two weeks of notes.

| Verdict | Option description |
| --- | --- |
| Deep | Has concrete techniques, tools, settings, or numbers I can follow |
| Light | Mostly news, opinion, or impressions, with little to follow concretely |
| Skip | Aims to promote a course or product or to bait keyword comments, with almost no content |

At first the duplicate check's options were just note titles. That way it caught almost no repeats of the same topic. Once I added the first line of each note's summary next to the title, it caught repeats like the seven Jev notes. If it is a duplicate, no new note is created and it is merged into the existing note. The differences and conflicts between sources are kept in a table.

Here too, low confidence goes to the side that is easier to undo. Merging as a duplicate is hard to undo, so it only merges at confidence 0.6 or higher. "Skip" with confidence below 0.6 is raised to "light". If the Jev call fails, collection is not blocked and continues as "deep".

## 3. Video pipeline: swapping three of five steps

The pipeline for my folk-tale narration channel also has several choosing and scoring steps. On November 30 I tested whether to switch five of them to Jev. This time I didn't switch right away. I sampled answers the existing models (Haiku, Sonnet) had already given and asked Jev again with the same inputs. The existing answers are not ground truth, but the pipeline runs fine on them, so I used them as the baseline.

| Step | Compared against | Result | Decision |
| --- | --- | --- | --- |
| First-pass folk tale filter | Haiku, 100 tales | 80% within 1 point | Switched to Jev |
| Costume check before drawing | 10 costume descriptions with known answers | All 10 split correctly | Newly added |
| Picking an actor from earlier episodes | One-shot pick | Failed, passed after reshaping the question | Switched to Jev |
| Story score | Sonnet, 50 tales | Same score on 16 | Kept Sonnet |
| Assigning dialogue speakers | Sonnet, two episodes of 60 lines each | Same speaker on 29 and 32 lines | Kept Sonnet |

![Terminal output recounting per-step agreement from the answers saved during the test](<../blog/jev-judgment-model-in-practice/yadam-jev-compare-term.png>)

The folk tale filter is a first pass over thousands of tales using only the title and the start of the text, so not missing good candidates matters more than exact scores. Of the 19 tales Haiku scored 4 or higher, Jev also scored 16 at 3 or higher. In the costume check, the hand-written costume descriptions (6 correct hanbok, 4 Chinese-style, kimono, or work clothes) all split at a 0.44 probability of being hanbok. But descriptions where another model turned an image into text were mixed. So I check the costume text on the character card before drawing, not the image.

![Probability that a costume description is hanbok. Hand-written descriptions split at 0.44, while descriptions converted from images are mixed](<../blog/jev-judgment-model-in-practice/yadam-jev-costume-en.png>)

Picking actors failed the first way I tried it. When I gave the list of earlier-episode actors as options and asked for one, probability got split between similar actors and "draw new" often won. So code filters by age and gender first (Jev is weak at comparing numbers), and for each remaining candidate I ask a true/false question: "Can this actor be reused as this character?" The story score must keep a stable ranking, but Jev scored 0.82 points higher on average. For dialogue speakers, only a little over half matched. I left those two as they were.

The first big job I did with Jev that same day was refiltering 6,850 folk tales with new criteria (bonus for family conflict and status reversal, penalty for filial piety stories). While it ran, I saw stories about a devoted daughter-in-law near the top and looked into it. Jev was not treating those stories as filial piety stories. So now if the title contains words like "devoted son", "devoted daughter-in-law", or "unfilial", code applies the penalty. That day Jev took 7,751 requests and cost $0.23.

![Last 30 days of usage in the TypeSafe console. The rightmost bar is November 30, the day of the refilter](<../blog/jev-judgment-model-in-practice/yadam-jev-usage.png>)

## Where I decided not to use it: automated trading

On September 19, while building an automated trading system, I planned a shadow experiment to see whether to use Jev for trading decisions. Jev's verdicts would only be logged, not applied to trades, and a few weeks later I would compare them with real results to decide. But the external market journal I meant to feed into the verdicts was never filled in over 22 trading days, and on October 24 I dropped the plan before building the shadow module. Not a single Jev call ever went into the trading flow.

## What was the same in all three places

The places were different, but the rules that remained were similar. Set a threshold for confidence, and below it, send things to the side that is easier to undo. Send to a new page, don't merge, look "deep". If a call fails, the main job doesn't stop. Code filters first where the model is weak, like comparing numbers. And decide whether to switch only after comparing against the answers I already have.

I wrote about the whole video pipeline in [A video pipeline running on one Mac](/en/blog/yadam-video-pipeline-one-mac/), and about filling actor images for free in [Using free image generators up to their limits](/en/blog/yadam-free-image-generators-hanbok/).
