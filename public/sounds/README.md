# Sound Files

This directory contains audio files used for notifications in the app.

## Required Files

### notification.mp3
A short notification sound played when users arrive at a tour stop.

**Specifications:**
- Duration: 0.5-1 second
- Format: MP3
- Size: < 50KB recommended

**Suggested sources for royalty-free sounds:**
- https://freesound.org/
- https://mixkit.co/free-sound-effects/
- https://www.zapsplat.com/

Search for: "notification", "ding", "chime", "alert"

## Usage

The notification sound is used in:
- `src/app/(user)/tour/[id]/navigate/page.tsx` - When user arrives at a stop
