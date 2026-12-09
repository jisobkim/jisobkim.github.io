---
title: 'Meta Muse is coming to Korea this month: notes from using it for illustrations,
  and invite code 37WNA7'
description: A report says Meta Muse may launch in Korea as early as December. Notes
  from using it in Japan to draw characters for narrated videos, and invite code 37WNA7,
  worth 1 billion tokens if entered within 48 hours of signing up.
pubDate: '2026-12-08'
tags:
- Meta Muse
- Muse invite code
- 37WNA7
- Muse Korea launch
- AI agent
- Muse tokens
heroImage: ../blog/muse-invite-code/muse-invite-cover-en.jpg
heroImages:
- ../blog/muse-invite-code/muse-invite-cover-en-16x9.jpg
- ../blog/muse-invite-code/muse-invite-cover-en-4x3.jpg
- ../blog/muse-invite-code/muse-invite-cover-en-1x1.jpg
---

> This post contains my Muse invite code. If you enter it, both you and I receive Muse tokens.

A Korean report says Meta's AI agent Muse may come to Korea as early as this month. According to an [ETnews article on December 2](https://www.etnews.com/20261202000353), Muse launched in the US in September, then expanded to Japan and Singapore in October, and to Mexico, Australia and the UK in November. Meta is reportedly working with Korean platforms to launch "within this month". The article also notes it could slip for technical reasons.

I have been using Muse since it opened in Japan, drawing characters for narrated folk-tale videos. In mid-November I posted my invite code on note in Japanese, and five people have used it so far. With the Korea launch close, here is the same in English.

**Invite code: 37WNA7**

## What the invite screen says

The Invite friends screen in Settings says: if a friend uses your code in Settings within 48 hours of signing up, you and your friend each get 1 billion Muse tokens. After 48 hours you cannot enter it. The code has a limited number of uses, and 25 are left as of today.

At the bottom it shows "You received 5 billion Muse tokens. 5 friends used your code." One billion per person, so the numbers add up.

The tokens are usage inside Muse only. They are not money and cannot be transferred.

## How I use it for illustrations

The videos are set in late Joseon Korea, so I keep the period rules (clothing, hairstyles, allowed objects, things that must not appear) and the art style in one long instruction, and have Muse draw one character at a time.

Muse checks its own result after drawing. Below, I asked for "upper body from the knees up" and got a full-body figure. Muse pointed out first that the figure was 93.4% of the frame height against a 90% target, and that the green background was not pure `#00FF00`. Then it asked with buttons whether to redraw or keep it. (The UI is in Korean.)

![After drawing, Muse reports what went wrong and offers next steps as buttons (the UI is in Korean)](<../blog/muse-invite-code/muse-selfcheck-en.png>)

I also run a scheduled task (Heartbeat) every 30 minutes. It works through queued requests in order, and finished jobs show up under "Today".

![A scheduled task running every 30 minutes and today's work log (the UI is in Korean)](<../blog/muse-invite-code/muse-heartbeat-en.png>)

How the pipeline drives this screen with browser automation is in [Building an image pipeline on Muse without an API](/en/blog/muse-image-pipeline-ego-lite/).

## The weekly limit fills first

Illustration burns tokens fast. On the day of the self-check capture above, the free weekly limit was already at 100%, and I had used 37% of my extra tokens with 1.8B left. The weekly limit resets every week, but extra tokens do not expire. The 1 billion tokens from an invite go into extra tokens too.

So drawing did not stop on days the weekly limit ran out. In the work log above, Muse checks "weekly limit 100%" and then keeps drawing Yun Deok-gi.

## Where to enter the code

1. Sign up for Muse (log in with a Meta account). The 48 hours start here.
2. Open Settings at the bottom left, and under "General", below usage, open the invite code menu.
3. Enter **37WNA7**.

The menu path is from my current account, so names may differ slightly in the Korean release.
