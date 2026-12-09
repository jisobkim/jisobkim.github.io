---
title: Weaverlet, a Mac Note App That Opens the Markdown Folder You Already Have
description: Weaverlet is a Mac Markdown note app that started from friction with
  my Obsidian vault. What it does, how it grew with live preview and 15 languages
  after launch, and where it is going.
pubDate: '2026-11-30'
tags:
- Weaverlet
- Markdown note app
- Mac app
- live preview
- localization
- Obsidian alternative
- indie development
heroImage: ../../blog/weaverlet/intro/weaverlet-intro-cover-en.png
heroImages:
- ../../blog/weaverlet/intro/weaverlet-intro-cover-en-16x9.jpg
- ../../blog/weaverlet/intro/weaverlet-intro-cover-en-4x3.jpg
- ../../blog/weaverlet/intro/weaverlet-intro-cover-en-1x1.jpg
---

Weaverlet is a Markdown note app for Mac that I build on my own. It opens the note folder you already have, so you can read, search and edit it as is. It is free on the Mac App Store, with no sign-up and no data collection. This post is for people seeing the app for the first time: why I made it, what it does now, and where it is going.

## It started with my own note folder

For several years I have kept work notes and things I studied as Markdown files and read them in Obsidian. The notes live in an iCloud folder, and there are more than 3,000 of them.

As the pile grew, so did the small chores. I wanted meeting notes sorted newest first and guides sorted by number, but setting a different sort order for each folder was hard. I got there with a plugin, but its config syntax was fiddly, and when it overlapped with another plugin, the sort order was silently ignored. I also wrote an entry note by hand for each folder, to say what to read first. To look at a PDF or a spreadsheet next to my notes, I had to switch to another app.

Looking back, I was spending more time tuning settings than writing notes. So I decided to build an app that opens the folder I already have and makes it easy to read, with no setup. I made the first commit on October 24 and submitted it to App Store review three weeks later. The details of that first month and the bug that blocked me the longest are in the [making-of post](/en/blog/weaverlet/making-of/).

## What the app does

![The demo folder right after opening it. The entry note opens first](<../../blog/weaverlet/intro/weaverlet-shot-start-en.png>)

The core idea is that there is no import. You open a folder and that is it. Notes stay as plain `.md` files. Nothing moves into a separate database, so you can use the same folder with other Markdown apps. The only thing the app writes into your folder is a small hidden folder that holds each folder's sort rules.

The things that bothered me at first became the backbone of the features. You can set name or modified-date order per folder, and set an entry note and reading order. Wikilinks and backlinks work with the syntax you already use, and when you rename or move a note, links to it are updated too. PDF, Word, PowerPoint, Excel, CSV, HWP, images and video open in the same window.

Search builds its index with SQLite FTS5's trigram tokenizer. Because it splits text into three-character pieces, it finds Korean from the middle of a word without a morphological analyzer. For the same reason, partial matches work in Japanese and Chinese too.

![Search with partial matching](<../../blog/weaverlet/intro/weaverlet-04-search-en.png>)

I left accounts out of the first version. With nothing to send to a server, there was no reason to ask people to sign up. There are no analytics or ads either, so the App Store privacy label is "Data Not Collected". Version history keeps the last 30 days, only on your Mac.

## What changed after launch

The biggest change since launch is how editing works. At first, clicking a paragraph in the reading view turned that whole block into a raw text field. That was fine for one paragraph, but clicking a long list or a callout turned a big chunk into raw text at once, and the screen jumped. This is the first thing people coming from Obsidian touch, so I fixed this feel first.

Live preview is now the default. Only the line with the cursor shows Markdown symbols, and every other line keeps its rendered look. Tables, Mermaid diagrams, math and callouts stay rendered until the cursor enters them, and then their whole source opens. It adds decorations on top of the CodeMirror 6 editor I already had, so saving and undo work as before. Along the way, I found that typing Korean right after opening a note could garble the first character, and fixed it by redrawing the line before IME composition starts.

![Only the paragraph with the cursor shows raw wikilinks. The callout, table and checklist stay rendered](<../../blog/weaverlet/intro/weaverlet-shot-live-en.png>)

The interface languages grew too. There were 13 at first, and with Japanese and Hindi there are now 15. For Japanese, I translated 923 app strings and wrote the App Store text and a [landing page](https://qn51z.com/weaverlet/ja/) in Japanese. Search already used trigrams, so Japanese needed no special work.

Requests from TestFlight went in as well. You can drop files from Finder onto the window or the Dock icon to open them. I also fixed renames that stalled for minutes in large iCloud folders.

## What's next

The direction stays the one I set at the start. The free version remains "an app that reads and edits the folder on your Mac well". Note sync across Macs and collaboration are being prepared as a paid version. Even when it comes, the current free app stays as it is.

Two more things are candidates. One is a TestFlight request: drawing circles and underlines by hand over notes and PDFs. I have not decided how to store the marks or how to keep them in place when paragraphs change. The other is plugins. To fit App Store review guidelines, they have to start without file or network access. So I plan to look first at renderer plugins that take the text of a code block and only return a picture.

Since I build this alone, you will likely hit rough spots. If something is inconvenient or a translation looks off, please let me know in the comments.

- Landing page: [qn51z.com/weaverlet](https://qn51z.com/weaverlet/)
- Mac App Store: [Weaverlet](https://apps.apple.com/us/app/weaverlet-markdown-notes/id6833345636?mt=12)
