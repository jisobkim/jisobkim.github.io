---
title: 'Muse invite code 37WNA7 (closed): how to get 1 billion Meta Muse tokens, and
  real token usage'
description: Invite code 37WNA7 reached its 30-use limit on December 11 and is closed.
  Enter a Meta Muse invite code in settings within 48 hours of signing up and you
  get 1 billion tokens. Where to enter it in the iPhone app, step by step, and how
  many image requests 1 billion tokens covered in my video pipeline.
pubDate: '2026-12-08'
updatedDate: '2026-12-11'
tags:
- Muse invite code
- Meta Muse invite code
- Muse referral code
- Muse 1 billion tokens
- 37WNA7
- Meta Muse
- Muse Korea launch
- Muse token usage
heroImage: ../blog/muse-invite-code/muse-invite-closed.jpg
heroImages:
- ../blog/muse-invite-code/muse-invite-closed-16x9.jpg
- ../blog/muse-invite-code/muse-invite-closed-4x3.jpg
- ../blog/muse-invite-code/muse-invite-closed-1x1.jpg
---

> On December 11, invite code 37WNA7 reached its 30-use limit. A sincere thank you to the thirty of you who used it. The code no longer gives tokens, but the steps below work the same with anyone else's code.

> This post contains my Muse invite code. If you enter it, both you and I get Muse tokens.

Meta's AI agent Muse launched in Korea on December 10 ([Hankyung, December 10](https://www.hankyung.com/article/202612100622i), in Korean). It follows the US in September and Japan in October.

Muse has friend invite codes. If a new user enters a code within 48 hours of signing up, the new user and the code owner each get 1 billion Muse tokens.

**Muse invite code: 37WNA7** (closed December 11)

## How to enter a Muse invite code (iPhone app)

The invite screen says: "If a friend signs up and uses the code in settings within 48 hours, you and your friend each get 1 billion Muse tokens." On December 11 all 30 uses were taken, and the invite screen now says "no invites left". My account is in Korean, so the screenshots show Korean labels.

![Muse invite screen (Korean UI): invite code 37WNA7, a copy referral link button, and the 48-hour, 1 billion token terms](<../blog/muse-invite-code/muse-invite-dialog.png>)

These steps are from the iPhone app (Muse v19.1.0).

1. Install the Muse app and sign up with a Meta account. The 48 hours start at sign-up.
2. Open the menu with the ☰ button at the top left of the chat screen and tap the gear at the bottom left of the menu to open settings. Scroll down. Between "Alarms" and "Data management" there is "Use referral code" with a gift box icon.
3. Tap it to open the "Use invite code" screen, and enter the invite code you received.

![Muse iPhone app (Korean UI): opening settings from the gear at the bottom left of the menu, scrolling down and tapping Use referral code opens the Use invite code screen. My account already used a code, so it says the referral code was already used](<../blog/muse-invite-code/muse-app-referral-code.gif>)

The last screen says "referral code already used" because my account already used one. A new account that has not used a code gets an input field there. Each account can enter a code once.

## How far 1 billion tokens go

Since November I have used the Japanese version of Muse to draw characters for narrated folk-tale videos. A pipeline calls Muse through browser automation. I described that setup in [Building an image pipeline with Muse and no API](/en/blog/muse-image-pipeline-ego-lite/). From the token logs that pipeline left behind, I worked out how many image requests 1 billion tokens covers.

### Asking Muse how many tokens are left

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

Each episode collects the results in `art/usage.jsonl` as lines like `{"at": "start", "tokens": 793000000}`. Below 1 billion, Muse answers in 1M steps. Above 1 billion, it only answers in 100M steps, like `1.9B`. So I left out the episodes where the balance was above 1 billion.

### Tokens per episode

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

### A switch for when tokens run out

By late November one episode took close to 200 million tokens. The extra tokens went down fast, so I added a switch that turns Muse off. If the file `state/muse-off` exists, the drawing step uses another tool in place of Muse.

```python
# Muse 한도가 찼을 때 state/muse-off 파일을 두면 그림·영상을 Grok만으로 만든다(Muse가 풀리면 지운다)
MUSE_OFF = (ROOT / "state" / "muse-off").exists()
```

The comment says: when the Muse limit is reached, put the `state/muse-off` file and images and videos are made with Grok only; delete it when Muse is available again.

From November 24, character fixes and background images moved to a local image model. On December 2, only Muse's video feature was blocked by a regional restriction (images still worked), so I added a separate `state/muse-video-off` that turns off video only.

The results were good. Muse checks its own output after drawing. Below, I asked for "above the knees" and got a full-body figure. Muse pointed out first that the figure height was 93.4%, above the 90% target, and that the green background was not pure `#00FF00`. Then it asked whether to redraw or keep it. A redraw also counts as one request.

![Muse reporting what went wrong after drawing and asking for the next step with buttons](<../blog/muse-invite-code/muse-selfcheck-en.png>)

## FAQ

**Are Muse tokens money?** No. They are usage inside Muse only and cannot be transferred.

**When do the 1 billion invite tokens expire?** The usage box in settings lists extra tokens as "no expiry". They are counted apart from the free weekly limit, which resets every week. Once the weekly limit is used up, usage comes out of extra tokens.

**What happens after 48 hours?** You can no longer enter a code. The invite screen says "within 48 hours of signing up".

**What does the referral link do?** "Copy referral link" on the invite screen copies a short message, the code 37WNA7, and the sign-up address `muse.ai/join`. The address has no code in it, so even after signing up through the link you enter the code in settings.
