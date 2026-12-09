---
title: 'Free image generators to their limits: GPT draws the hanbok, a local model
  draws the faces'
description: I measured free image limits on ChatGPT, Gemini, and an EBS learning
  AI. A local model drew hanbok as Chinese clothes, so GPT draws the outfits and it
  swaps faces.
pubDate: '2026-11-30'
tags:
- free image generation
- ChatGPT free images
- Gemini image limit
- local image model
- hanbok illustration
- image to image
- face swap
- YouTube automation
heroImage: ../blog/yadam-free-image-generators-hanbok/yadam-free-gen-cover-en.jpg
heroImages:
- ../blog/yadam-free-image-generators-hanbok/yadam-free-gen-cover-en-16x9.jpg
- ../blog/yadam-free-image-generators-hanbok/yadam-free-gen-cover-en-4x3.jpg
- ../blog/yadam-free-image-generators-hanbok/yadam-free-gen-cover-en-1x1.jpg
---

> I am building in code a channel that narrates yadam (Korean folk tales) for listeners in their 60s to 80s who leave it playing. The whole flow is in [A video pipeline on one Mac](/en/blog/yadam-video-pipeline-one-mac/).
>
> Update (2026-11-30): The evening this post went up, I stopped using pictures from the local model (klein). Its style looked off next to the existing pictures, and at 4 minutes per image it held up the art step. The supporting cast now uses the free GPT and Gemini pictures as they are, without face swaps. The face-swap part below is a record of what I did until then.

One episode has several character pictures. The lead is drawn fresh for each episode, but supporting roles like the tavern keeper, the constable, or the farmhand reuse people drawn in earlier episodes. The more actors I can reuse, the fewer new pictures I need. On November 30 I decided to fill this list of supporting actors a little each day using only free limits.

There is a reason for going free. Since November 25, the paid tokens on my image service go only to video (adding motion to still pictures). The tool that draws the main episode pictures is also already decided. So I kept the supporting cast work outside the pipeline, and first measured where I could draw for free and how much.

## Three free services, up to their limits

I tested ChatGPT free, Gemini, and the AI practice service that EBS (Korea's public education broadcaster) runs for education. In all of them I drove the logged-in page with browser automation.

| Service | Measured limit | Result |
| --- | --- | --- |
| ChatGPT free | 3 images per 24 hours | Keeps the art style well. Adopted |
| Gemini | 2 to 3 per day | It is the backup for main episode pictures, so I use only 2 per day |
| EBS learning AI | 40,000 tokens per day, about 7 to 8% per request | All 3 image attempts failed. Dropped because the terms forbid commercial use |

ChatGPT gives few images, but it is good at editing them. I attached one character picture from an earlier episode and asked it to change one thing while keeping "the same person, same face, same pose, same green background, same art style." Closed eyes, pointing with a finger, holding a lantern: in each one even the worn patches on the clothes stayed.

![The original picture on the left, then results from ChatGPT free where only closed eyes, pointing, and holding a lantern were changed](<../blog/yadam-free-image-generators-hanbok/yadam-gpt-edits.jpg>)

The EBS service has five models (EXAONE, Solar, ChatGPT, Gemini, Claude). The 40,000 tokens per day was a limit shared across all models, and each request cut 7 to 8% of it whether I asked something short or long. It looks like most of it is hidden input (system prompt, search results) rather than the answer length. All three image requests ended with "It's hard for me to answer right now." Above all, the terms of use forbid commercial activity without prior consent. I can't use it for a channel meant to earn money, so I stopped there.

## A local model draws hanbok as Chinese clothes

I was short on images, so I also drew the cast with a local model to compare. I gave the local image model running on a Mac Studio (FLUX.2 klein 4B) the character card text and had it draw each supporting actor from scratch. The faces and style were fine, but the clothes were the problem. Hanbok described in text came out as short jackets with buttons and a mandarin collar.

So I tried changing the order. First I asked it to put the clothes from a GPT picture onto the face picture the local model drew. Only the bamboo hat and the bundle came over, and the clothes stayed the same. The other way around, with the GPT clothes picture as the first reference and "change only the face," the clothes, props, and style all stayed and only the face changed. It takes about 4 minutes per image.

![From the left: a character the local model drew from the card text alone, the picture to take the clothes from, the result of swapping only the face onto that picture, and the result of the reverse order (only the bamboo hat and bundle came over)](<../blog/yadam-free-image-generators-hanbok/yadam-klein-swap.jpg>)

This is the instruction I give the local model. Image 1 is the clothes picture, and image 2 is the picture to take the face from.

```python
SWAP = ("Edit image 1: replace only the face, age and hair of the person in image 1 with those of the person in image 2 "
        "(same eyes, eyebrows, nose, mouth, skin and age). Keep everything else of image 1 exactly: the hat or headwear, "
        "the clothes, their colors and patches, the props, the pose, the art style and the flat green background.")
```

The local model was better at editing an existing picture than at drawing from scratch. So I split the work. Free GPT draws the clothes, and the local model only makes the faces.

## A little every night

Now launchd runs this job every day at 02:15. The cast list has 35 people. I mixed ages evenly from a newborn to old people, and the jobs follow the costume categories of historical dramas (scholar, minister, lady of the house, clerk, constable, tavern keeper, farmhand, peddler, wild ginseng hunter, and so on). Each character has a different outer garment color.

To save the 3 free GPT images per day, I have it draw clothes for 6 people in one image (2 columns, 3 rows). I cut the image into cells and use them as clothes pictures, and the local model makes a new face from the card and swaps it in. At the same time it changes the outer garment to another traditional color (indigo, mugwort green, chestnut, and so on). That keeps it from looking like the GPT version made from the same clothes picture. Clothes where the color signals status, like military uniforms, official robes, monk's robes, and mourning clothes, keep their color.

![The clothes picture GPT drew (left), and the result after the local model swapped the face and changed the outer garment color (right)](<../blog/yadam-free-image-generators-hanbok/yadam-cast-recolor.jpg>)

The same day I started filling backgrounds the same way. I keep a list of 20 places like a tavern, a main hall, a ferry landing, and a village school, and draw a few each day. I get the finished pictures on Discord and mark only the ones to drop.

I also fixed something while looking at the pictures. I drew the county magistrate in the official robe (dallyeong), and he looked like someone who had walked into the royal palace. So I changed the magistrate to military dress and decided to use the official robe only in palace scenes or when a secret royal inspector appears.

## What is left

The list is filling up a few people per day. When it is full, I plan to use the leftover tokens on the image service to add pose and prop variations of the same actors.

How I called the image service with browser automation is in [this post](/en/blog/muse-image-pipeline-ego-lite/).
