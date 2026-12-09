# FramePost

FramePost turns a folder of screenshots into a self-contained HTML gallery. It runs in your browser and works offline.

**[Open FramePost in your browser](https://be8rikbebrik.github.io/framepost/)**

## Make a gallery

1. Open the online editor above. For offline use, download or clone this repository and open `index.html`.
2. Drop in PNG, JPEG or WebP screenshots, or use **Choose images**.
3. Give the story a title, write captions, and use the arrows to arrange the frames.
4. Choose **Preview gallery** to check the result, then **Download HTML**.

The downloaded file contains the images and styles. Open it directly in a browser or send the file to someone else. The draft stays in the editor tab until you close or reload it.

FramePost supports up to 40 frames of 20 MiB each. It scales images to at most 1920 pixels on the longest side and re-encodes them as WebP (PNG if the browser lacks a WebP encoder). The export contains the new image data without the original image metadata. For an animated image, the export contains a still frame.

FramePost doesn't upload images, use analytics, or require an account. The exported gallery includes no JavaScript and makes no network requests.

## Development

The app is plain HTML, CSS and JavaScript with no build step or runtime dependencies. Run the exporter tests with Node.js 22 or newer.

```sh
node --test
```

[MIT License](LICENSE)
