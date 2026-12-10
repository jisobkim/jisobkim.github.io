---
title: 'Meta Muse token usage: how many tokens an image request takes, the Korea launch,
  and invite code 37WNA7'
description: Meta Muse launched in Korea on December 10. From the token logs my video
  pipeline kept while drawing with Muse, I worked out how many tokens one image request
  takes. Also invite code 37WNA7, worth 1 billion tokens if entered within 48 hours
  of signing up.
pubDate: '2026-12-08'
updatedDate: '2026-12-10'
tags:
- Meta Muse
- Muse tokens
- Muse usage
- Muse invite code
- 37WNA7
- Muse Korea launch
- image generation
heroImage: ../blog/muse-invite-code/muse-invite-cover-en.jpg
heroImages:
- ../blog/muse-invite-code/muse-invite-cover-en-16x9.jpg
- ../blog/muse-invite-code/muse-invite-cover-en-4x3.jpg
- ../blog/muse-invite-code/muse-invite-cover-en-1x1.jpg
---

> This post contains my Muse invite code. If you enter it, both you and I get Muse tokens.

Meta's AI agent Muse launched in Korea on December 10 ([Hankyung, December 10](https://www.hankyung.com/article/202612100622i), in Korean). It follows the US in September and Japan in October.

Since November I have used the Japanese version of Muse to draw characters for narrated folk-tale videos. A pipeline calls Muse through browser automation. I described that setup in [Building an image pipeline with Muse and no API](/en/blog/muse-image-pipeline-ego-lite/). This post is about the token logs that pipeline left behind. I wanted to know how many image requests the 1 billion tokens from an invite code actually buy.

**Invite code: 37WNA7**

## Asking Muse how many tokens are left

Muse has no API for usage. So at the start and end of each drawing step, the pipeline opens a new side chat and asks Muse directly.

```python
TOKENS_Q = "추가 토큰이 지금 정확히 몇 개 남았는지 반올림하지 말고 숫자 하나로만 한 줄에 답해 줘(예: 943,215,880)."
```

The question says "exactly how many extra tokens are left, no rounding, as a single number". An exact number never came back. The answers look like this (translated):

```text
The exact remaining amount is not provided. What I can see is 793M extra tokens left (21% used).
380M extra tokens left. Only values rounded to M are shown, so the exact remaining amount is not visible.
```

The wording changes every time, so a separate function pulls out the number. It turns `793M`, `1.9B` and the Korean `9억 4,321만` (943.21 million) into a token count. Korean units 억 (100 million) and 만 (10,000) are added together. For the others it takes the largest number.

```python
UNIT = {"억": 10**8, "만": 10**4, "B": 10**9, "M": 10**6, "K": 10**3}

def parse_tokens(text: str) -> int | None:
    total, best = 0, None
    for num, unit in re.findall(r"(\d[\d,]*(?:\.\d+)?)\s*(억|만|B|M|K)?", text):
        v = float(num.replace(",", "")) * UNIT.get(unit, 1)
        if unit in ("억", "만"):
            total += v
        else:
            best = max(best or 0, v)
    vals = [v for v in (total, best) if v]
    return round(max(vals)) if vals else None
```

Each episode collects the results in `art/usage.jsonl` as lines like `{"at": "start", "tokens": 793000000}`. Resolution is the problem. Below 1 billion, Muse answers in 1M steps. Above 1 billion, it answers like `1.9B`, in 100M steps. So I left out the episodes where the balance was above 1 billion.

## Tokens per episode

The drawing step runs several times per episode. The first run draws most of the scenes, and later runs redraw a few images that need fixes. I added up the start-to-end differences within each episode and divided by the number of requests in that episode (lines in `prompts.jsonl`, redraws included).

| Episode | Tokens used | Requests | Per request |
| --- | --- | --- | --- |
| ep04 | 27M | 177 | about 0.15M |
| ep05 | 34M | 156 | about 0.22M |
| ep06 | 31M | 127 | about 0.24M |
| ep07 | 47M | 187 | about 0.25M |
| ep20 | 175M | 216 | about 0.81M |
| ep21 | 237M | 447 | about 0.53M |
| ep23 | 190M | 395 | about 0.48M |

The early episodes (early November) took 0.15 to 0.25M per request. From ep20 on (late November) it was 0.5 to 0.8M. The requests got longer in between: they now attach a style reference sheet and character cards, plus rules for late Joseon clothing. I did not measure the cause separately, though. The balance questions also use a few tokens, and those are included in these numbers.

By this range, 1 billion tokens is about 1,200 to 6,600 requests. Short requests land near the top, and requests with several reference images near the bottom. In our pipeline that is 4 to 37 episodes.

## A switch for when tokens run out

By late November one episode took close to 200 million tokens. The extra tokens went down fast, so I added a switch that turns Muse off. If the file `state/muse-off` exists, the drawing step uses another tool in place of Muse.

```python
# Muse 한도가 찼을 때 state/muse-off 파일을 두면 그림·영상을 Grok만으로 만든다(Muse가 풀리면 지운다)
MUSE_OFF = (ROOT / "state" / "muse-off").exists()
```

The comment says: when the Muse limit is reached, put the `state/muse-off` file and images and videos are made with Grok only; delete it when Muse is available again.

From November 24, character fixes and background images moved to a local image model. On December 2, only Muse's video feature was blocked by a regional restriction (images still worked), so I added a separate `state/muse-video-off` that turns off video only.

The results were good. Muse checks its own output after drawing. Below, I asked for "above the knees" and got a full-body figure. Muse pointed out first that the figure height was 93.4%, above the 90% target, and that the green background was not pure `#00FF00`. Then it asked whether to redraw or keep it. A redraw also counts as one request.

![Muse reporting what went wrong after drawing and asking for the next step with buttons](<../blog/muse-invite-code/muse-selfcheck-en.png>)

## Invite code terms

These are the terms on the invite screen in settings. If a friend signs up and enters the code in settings within 48 hours, the friend and I each get 1 billion Muse tokens. After 48 hours the code cannot be entered. The code has a fixed number of uses: 25 were left as of December 8. Five people have used it so far.

Tokens are usage inside Muse only. They are not money and cannot be transferred. The free weekly limit resets every week, but invite tokens go into extra tokens and do not expire. The numbers in the table above are this extra-token balance.

1. Sign up for Muse (log in with a Meta account). The 48 hours start here.
2. Open settings at the bottom left, and open the invite code menu under usage in "General".
3. Enter **37WNA7**.

Menu names are from my Japanese account, so the Korean version may label them a little differently.
