---
title: "I Talk, It Types: Why I Built BabbleScribe"
date: 2026-12-01
updated: 2026-12-02
category: engineering
tags: [android, speech-to-text, privacy, side-project]
excerpt: "I'm a lazy typist who would rather call than text. Then life got busy, the calls stopped, and the long messages kept coming. Voice typing saved me, but the good tools charge every month and send every word to a server. So I built my own, and it's free and open source."
slug: why-i-built-babblescribe
readTime: 5
featured: true
cover: /assets/images/babblescribe/story-cover-2026-12.png
badge: "Free and open source"
event: "Android 11+"
highlights:
  - "Works offline: speech models run on the phone, even with no signal"
  - "You choose where your words go: your phone, your own server, or a cloud key you bring"
  - "No account, no ads, no tracking, and I never see your audio, notes or keys"
---

I'll be honest about where this started. I'm lazy at typing.

Not lazy about everything, I hope. Just typing. When a friend sends me a long message, my instinct has always been to call them back. A two minute call beats ten minutes of thumbs on glass, and it feels more human anyway.

That worked for years. Then life got busy. Calls got harder to fit in, and the messages kept coming. Long ones. The kind where someone tells you what is really going on with them, and they deserve a real reply, not a thumbs up.

So I started talking to my phone instead.

## Voice typing got me hooked

Speech to text turned out to be the thing I didn't know I needed. I could answer a long message the same way I would say it on a call. I could catch a thought while walking somewhere. Typing is slow, and it has never been my strong suit. Talking is something I do all day anyway.

The more I used it, the more two things bothered me.

The first was money. The good tools charge you every month, just to turn your voice into text, on a phone that already has a perfectly capable chip inside it.

The second was where my words went. Everything I said was sent to someone else's server. For most things I honestly don't mind. A grocery list or a reply about dinner plans can go wherever it likes. But some thoughts are mine. A note about something personal. A half formed idea I'm not ready to share. A reply to a friend who is going through a hard time. I wanted those to stay on my phone.

I didn't want to give up the best models either. When I'm online and it's nothing sensitive, I want the most accurate transcription I can get. I just wanted to be the one who decides, one note at a time.

## So I built the thing I wanted

That became BabbleScribe, and the whole idea is choice.

**Deep in a forest with no signal?** You can still get the thought down. Download a speech model once, and the phone does the work offline. Nothing leaves it.

**Online, and it's nothing secret?** Add your own key for a powerful cloud model and get the best accuracy you can.

**Not sure yet?** You don't have to decide in the moment. Record it on the phone now. Later, when you're back online, tap Transcribe again and run the same recording through a stronger model. Your first version stays saved, so nothing is lost.

Then there's the one I ended up using far more than I expected. Someone sends me a voice message on WhatsApp. I'm sitting in a meeting room, I can't play it out loud, and I don't have headphones with me. So I share the voice note to BabbleScribe and read it instead. If it's personal, say a friend talking about their day, I choose "On this phone" and it is transcribed right there. The audio is not sent anywhere.

## None of this is a new idea

I want to be upfront about this. Voice typing isn't new, and I'm not claiming I invented anything. What I tried to do is piece a lot of good things together in one place, and make them work the way I actually live:

- Dictate into any app with a voice keyboard or a small floating mic
- One notes list where every recording keeps its audio
- Two dictation languages with a single toggle, because I switch between English and Tamil all the time
- Polishing that cleans up filler words and punctuation, and it can run on the phone too
- Meetings, with the option to find who spoke
- One switch that keeps everything on the phone whenever I want that

One detail I care about a lot: polishing is never allowed to flip your meaning. If a cleaned up version drops a "not" or adds one, it gets thrown away and you keep your own words.

It's the combination that makes it useful, at least for me.

## I built it for me. Then my friends asked for it.

This started as a tool for exactly one person. Me.

Then I showed it to a couple of friends. They didn't just say "cool". They asked how they could get it. Some of them care a lot about privacy, and the idea that it could run fully on the phone, with no account and nothing tracked, mattered to them as much as it did to me.

That's when I thought, why keep it to myself?

## Where it is now

BabbleScribe is out now. It is free and open source under the Apache 2.0 licence, for Android 11 or newer.

You install it from GitHub. It is not on Google Play yet. A new Play developer account needs a group of testers before it can publish, so the GitHub release is the way to get it for now.

There's no account, no ads and no tracking. I don't run a server for it, so I never see your audio, your notes or your keys.

**[Download the APK from GitHub](https://github.com/Sudhan30/babblescribe/releases/latest)**

You can read the code in the [source repo](https://github.com/Sudhan30/babblescribe), and there is more about the app at [babblescribe.com](https://babblescribe.com).

If you want the technical side, how the speech flow works and how polishing keeps your meaning, I wrote about that in [an earlier post](/post/babblescribe-private-voice-typing).

This is the version I'm putting my name on. I'm not planning a big list of new features next. I'm going to listen, fix what's rough and make what's already there better. When you try it, I'd really like to hear what works for you and what doesn't. Leave a comment below, or write to support@babblescribe.com.

And if you're like me, someone who would rather talk than type, I hope it saves you a few long replies.
