---
title: 'Two Korean folders vanished from the Obsidian sidebar: NFD folder names on
  macOS'
description: Two Korean folders were on disk but missing from the Obsidian sidebar.
  The cause was NFD folder names, and macOS APFS kept them from fixing themselves.
pubDate: '2026-12-02'
tags:
- Obsidian
- Obsidian folder not showing
- NFD
- NFC
- Unicode normalization
- macOS APFS
- Hangul jamo
- file names
heroImage: ../blog/obsidian-korean-folder-nfd-apfs/nfd-cover-en.jpg
heroImages:
- ../blog/obsidian-korean-folder-nfd-apfs/nfd-cover-en-16x9.jpg
- ../blog/obsidian-korean-folder-nfd-apfs/nfd-cover-en-4x3.jpg
- ../blog/obsidian-korean-folder-nfd-apfs/nfd-cover-en-1x1.jpg
---

On August 13, the `유튜브` (YouTube) and `쓰레드` (Threads) folders under `3-Resources` disappeared from my Obsidian vault's sidebar. They hold my research notes, so files were still piling up in them. On disk, `유튜브` still had 875 notes and `쓰레드` had 84. Another Mac that opens the same vault showed all the files too.

The odd part was where they went missing. The sidebar read `스터디 → 위키 → 취미 → X`, but it should have been `스터디 → 쓰레드 → 위키 → 유튜브 → 취미 → X`. Only those two folders were gone from the spots where sorting should have put them.

## The same "유튜브" can be stored two ways

Korean text can be stored in a computer in two ways. NFC stores each syllable as one precomposed character. NFD splits each syllable into its individual jamo (the letters that make up a syllable). "유튜브" is 3 characters in NFC and 6 in NFD: ㅇ·ㅠ·ㅌ·ㅠ·ㅂ·ㅡ. They look identical on screen, but compared as strings they are different names.

I scanned every folder name in the vault by normalization form. The only NFD folders were the two that had vanished (apart from a few under `Tags/` left by a plugin). Files were a different story. 992 files had NFD names, and all of them showed up fine. The problem only happened with folder names.

## Why it didn't fix itself

Every script that saves notes was running `mkdir -p` with the NFC name. Even so, the folders stayed NFD. The cause is the macOS file system, APFS. APFS doesn't distinguish normalization forms, so accessing a path by its NFC name finds the same folder stored as NFD. That means `mkdir -p` neither creates a new folder nor fixes the name. It just uses the existing NFD folder.

Today I recreated the situation in a temporary folder to check. If I create a folder with an NFD name and access it by its NFC name, the existence check passes and the inode is the same. Running `mkdir -p` with the NFC name still leaves the stored name as NFD.

![The situation recreated in a temporary folder. The NFC name reaches the same folder, and it stays NFD after mkdir -p. After the two-step rename it becomes NFC](<../blog/obsidian-korean-folder-nfd-apfs/nfd-terminal-en.png>)

I couldn't find when the names first became NFD. A plugin cache (`.smart-env`) still has traces of an older `3-Resources/콘텐츠분석/유튜브/` layout (콘텐츠분석 means "content analysis"), so my guess is that the NFD names came along when I moved the folders up a level.

## How I renamed them

In August, I figured that on APFS, which treats both names as the same path, renaming NFD straight to NFC would do nothing. So I renamed twice, going through a temporary name.

```python
import os, unicodedata
V = "<vault>/3-Resources"
for name in ("유튜브", "쓰레드"):
    nfc = unicodedata.normalize("NFC", name)
    stored = [e for e in os.listdir(V) if unicodedata.normalize("NFC", e) == nfc][0]
    if stored == nfc:
        continue
    tmp = os.path.join(V, f"__nfcfix_{nfc}")
    os.rename(os.path.join(V, stored), tmp)   # step 1: temporary name
    os.rename(tmp, os.path.join(V, nfc))      # step 2: NFC name
```

Both folders switched to NFC with their item counts unchanged (876 and 85), and they came back to the sidebar. The vault syncs between two Macs over iCloud, so I renamed on one Mac only and let sync carry the change. Renaming on both sides could cause conflicts.

While writing this, I tested again today. On the current macOS (27.2.1), a plain `mv` from the NFD name to the NFC name also worked. I couldn't confirm whether my August judgment was right at the time. But the two-step approach gives the same result either way, so I keep using it.

## If it happens again

If a folder disappears from the sidebar but is still on disk, check the normalization form of its name first. For a single folder, this one-liner does it.

```bash
python3 -c 'import os,sys,unicodedata as u; [print("NFD" if n != u.normalize("NFC", n) else "NFC", n) for n in os.listdir(sys.argv[1])]' .
```

For checking just a few characters, I also made a [Korean NFC/NFD checker](/en/tools/nfc-nfd/) that runs right in the browser. It shows which form the pasted text is in, converts it to either form, and copies it. Input is never sent to a server.

![The Korean NFC/NFD checker with an NFD example. Decomposed jamo characters are highlighted in orange](<../blog/obsidian-korean-folder-nfd-apfs/nfd-tool-en.png>)

I ran into the same NFD problem again in my wiki cleanup automation. 21 of 74 wiki pages had NFD names, so I convert them all to NFC before comparing, to match the NFC names the model returns. I wrote that story up in [Putting Jev, a judgment-only model, to work](/en/blog/jev-judgment-model-in-practice/).
