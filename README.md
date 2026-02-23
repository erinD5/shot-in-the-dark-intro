# Shot In The Dark — 3D Gallery with AI

A modern 3D WebGL photography gallery built with React Three Fiber, inspired by the [v0 3D Gallery Photography Template](https://v0.app/templates/3-d-gallery-photography-template-JUFK37Esjlj), with a conversational AI layer on top.

## Features

- **3D WebGL Gallery** — Images arranged in 3D space with reflective floor, orbit controls, and smooth animations
- **Slideshow Navigation** — Arrow buttons, dot indicators, and click-to-focus on any image
- **Conversational AI** — Chat with a gallery assistant that knows the current slide and can describe images, answer questions, and navigate the gallery via natural language

## Tech Stack

- React + Vite
- React Three Fiber + Three.js
- @react-three/drei (Environment, MeshReflectorMaterial, OrbitControls)
- Framer Motion
- Tailwind CSS

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## AI Integration

The chat uses a **mock AI** that responds contextually based on gallery metadata. To connect a real LLM (OpenAI, Anthropic, etc.):

1. Add your AI SDK (e.g. `@ai-sdk/openai`, `@vercel/ai`)
2. Replace the `getAIResponse` function in `src/components/AIChat.jsx` with an API call
3. Pass the current slide index and gallery context in the system/user prompt

## Customization

- **Gallery content**: Edit `src/data/galleryData.js` to add/change images
- **Styling**: Modify Tailwind classes in components or `tailwind.config.js`
