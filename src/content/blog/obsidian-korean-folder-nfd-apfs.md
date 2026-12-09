---
title: '한글 폴더 두 개만 Obsidian 사이드바에서 사라졌다: macOS의 NFD 폴더 이름'
description: 디스크에는 멀쩡히 있는 한글 폴더 두 개가 Obsidian 사이드바에서만 안 보였다. 원인은 자모가 분리된 NFD 폴더 이름이었다.
  macOS APFS가 NFC 이름도 같은 폴더로 받아 줘서 저절로 고쳐지지 않았던 이유와 바꾼 방법.
pubDate: '2026-12-02'
tags:
- Obsidian
- 한글 폴더 안 보임
- NFD
- NFC
- 유니코드 정규화
- macOS APFS
- 자모 분리
- 파일 이름
heroImage: ./obsidian-korean-folder-nfd-apfs/nfd-cover.jpg
heroImages:
- ./obsidian-korean-folder-nfd-apfs/nfd-cover-16x9.jpg
- ./obsidian-korean-folder-nfd-apfs/nfd-cover-4x3.jpg
- ./obsidian-korean-folder-nfd-apfs/nfd-cover-1x1.jpg
---

8월 13일, Obsidian vault의 `3-Resources` 아래에서 `유튜브`와 `쓰레드` 폴더가 사이드바에서 사라졌다. 리서치 노트를 모아 두는 폴더라 파일은 계속 쌓이는 중이었다. 디스크에는 `유튜브`에 노트 875개, `쓰레드`에 84개가 그대로 있었다. 같은 vault를 보는 다른 Mac에서도 파일은 다 보였다.

이상한 점은 사라진 자리였다. 사이드바는 `스터디 → 위키 → 취미 → X` 순으로 보였는데, 원래는 `스터디 → 쓰레드 → 위키 → 유튜브 → 취미 → X`여야 한다. 정렬상 있어야 할 자리에서 두 폴더만 빠져 있었다.

## 같은 "유튜브"가 두 가지로 저장된다

한글은 컴퓨터에 두 가지로 저장될 수 있다. 완성된 글자 하나로 저장하는 NFC와, 자모를 낱낱이 나눠 저장하는 NFD다. "유튜브"는 NFC로 3글자, NFD로 ㅇ·ㅠ·ㅌ·ㅠ·ㅂ·ㅡ 6글자가 된다. 화면에서는 똑같이 보이지만 문자열로 비교하면 다른 이름이다.

vault 전체의 폴더 이름을 정규화 형식별로 훑어봤다. NFD 폴더는 사라진 두 개뿐이었다(플러그인이 남긴 `Tags/` 아래 몇 개를 빼면). 파일은 사정이 달랐다. NFD 이름인 파일이 992개나 있었는데 모두 정상으로 보였다. 문제는 폴더 이름에서만 생겼다.

## 왜 저절로 고쳐지지 않았나

노트를 저장하는 스크립트는 모두 NFC 이름으로 `mkdir -p`를 하고 있었다. 그런데도 폴더는 계속 NFD로 남아 있었다. 원인은 macOS 파일 시스템(APFS)에 있다. APFS는 정규화 형식을 구분하지 않아서, NFC 이름으로 접근해도 NFD로 저장된 같은 폴더를 찾아 준다. 그래서 `mkdir -p`는 새 폴더를 만들지도, 이름을 고치지도 않고 기존 NFD 폴더를 그대로 쓴다.

오늘 임시 폴더에서 같은 상황을 다시 만들어 확인했다. NFD 이름으로 폴더를 만들고 NFC 이름으로 접근하면, 존재 확인도 통과하고 inode도 같다. NFC 이름으로 `mkdir -p`를 해도 저장된 이름은 NFD 그대로다.

![임시 폴더에서 다시 만든 상황. NFC 이름으로 같은 폴더가 잡히고, mkdir -p 뒤에도 NFD로 남는다. 2단계 이름 바꾸기 뒤에는 NFC가 된다](<./obsidian-korean-folder-nfd-apfs/nfd-terminal.png>)

처음에 NFD가 된 시점은 찾지 못했다. 예전에 `3-Resources/콘텐츠분석/유튜브/` 구조였던 흔적이 플러그인 캐시(`.smart-env`)에 남아 있어서, 폴더를 위로 옮길 때 따라온 것으로 짐작만 한다.

## 이름을 바꾼 방법

8월에는 두 이름을 같은 경로로 보는 APFS에서 NFD를 NFC로 바로 옮기는 것은 소용이 없다고 보고, 임시 이름을 거쳐 두 번 바꿨다.

```python
import os, unicodedata
V = "<vault>/3-Resources"
for name in ("유튜브", "쓰레드"):
    nfc = unicodedata.normalize("NFC", name)
    stored = [e for e in os.listdir(V) if unicodedata.normalize("NFC", e) == nfc][0]
    if stored == nfc:
        continue
    tmp = os.path.join(V, f"__nfcfix_{nfc}")
    os.rename(os.path.join(V, stored), tmp)   # 1단계: 임시 이름
    os.rename(tmp, os.path.join(V, nfc))      # 2단계: NFC 이름
```

두 폴더 모두 항목 수(876개, 85개)가 그대로인 채 NFC로 바뀌었고 사이드바에 돌아왔다. vault가 iCloud로 두 Mac에서 동기화되기 때문에 이름은 한쪽 Mac에서만 바꾸고 동기화로 전해지게 했다. 양쪽에서 바꾸면 충돌이 날 수 있어서다.

글을 쓰며 오늘 다시 시험해 보니, 지금 macOS(27.2.1)에서는 NFD 이름을 NFC 이름으로 바로 `mv`해도 바뀌었다. 8월의 판단이 그때도 맞았는지는 확인하지 못했다. 다만 2단계 방식은 어느 쪽이든 결과가 같으니 그대로 쓴다.

## 다음에 같은 일이 생기면

폴더가 사이드바에서 사라졌는데 디스크에는 있다면, 이름의 정규화 형식부터 본다. 폴더 하나는 아래 한 줄로 확인할 수 있다.

```bash
python3 -c 'import os,sys,unicodedata as u; [print("NFD" if n != u.normalize("NFC", n) else "NFC", n) for n in os.listdir(sys.argv[1])]' .
```

글자 몇 개만 확인하고 싶을 때 쓰려고 브라우저에서 바로 쓰는 [한글 NFC/NFD 확인기](/tools/nfc-nfd/)도 만들어 두었다. 붙여 넣은 글자가 어느 쪽인지 보여 주고, 한쪽으로 바꿔 복사한다. 입력은 서버로 보내지 않는다.

![한글 NFC/NFD 확인기에 NFD 예시를 넣은 화면. 자모 분리 글자가 주황색으로 표시된다](<./obsidian-korean-folder-nfd-apfs/nfd-tool-ko.png>)

같은 NFD 문제는 위키 정리 자동화에서도 다시 만났다. 위키 페이지 74개 중 21개가 NFD 이름이어서, 모델이 돌려주는 NFC 이름과 맞추려고 비교 전에 모두 NFC로 바꾼다. 그 이야기는 [판단 전용 모델 Jev 적용기](/blog/jev-judgment-model-in-practice/)에 적었다.
