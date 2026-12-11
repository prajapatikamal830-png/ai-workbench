# Swaraj // Sovereign On-Premise Agentic AI Workbench

<!-- Local development and usage documentation. -->

An ultra-premium, 100% offline, sovereign agentic AI workbench built for confidential industrial engineering.

Powered by open-weight local multimodal LLMs (`moondream:latest`, `gemma2:2b` via Ollama), local SQLite persistence via `@libsql/client`, Next.js 16 App Router, Tailwind CSS v4, and a tailored Google Gemini-inspired UI.

![Swaraj AI Workbench](/public/logo.png)

## Core Capabilities

- **100% Air-Gapped & Offline**: Zero telemetry, zero cloud dependencies. Works completely disconnected on local network at `http://127.0.0.1:11434`.
- **NotebookLM Source Grounding & Anti-Hallucination**:
  - Upload handwritten note photos or digital notes into persistent SQLite storage.
  - One-click Vision AI transcription for handwriting.
  - Strict zero-hallucination grounding with verified source citations `[1]`, `[2]`.
  - 1-Click Studio tools: Executive Briefing Doc, Study Guide & Quiz, FAQ Generator, Action Item Checklists, and Audio Overview Scripts.
- **Gemini Personal Intelligence**:
  - Contextual user profile injection for local models.
  - Multi-select response style directives (Concise, Code-First, Air-Gapped, Structured).
  - Persistent saved memories & facts remembered across all sessions.
  - Quick-switch personas (*Code Architect*, *Concise Debugger*, *Data Analyst*, *Creative Strategist*).
- **SQLite Persistence**: Complete conversation history, prompt run logs, token-per-second telemetry, and execution duration stored locally in `workbench.db`.
- **Gemini-Style Unified UI**:
  - 5-color high-contrast sovereign palette: Black (`#000000`), Prussian Blue (`#14213D`), Orange (`#FCA311`), Alabaster (`#E5E5E5`), and White (`#FFFFFF`).
  - Single-click collapsible sidebar with instant response restore.
  - Real-time token streaming with syntax highlighting and copy-to-clipboard code blocks.

## Tech Stack

- **Framework**: Next.js 16.4.0 (Turbopack, App Router)
- **Local LLM Engine**: Ollama (`http://127.0.0.1:11434`, default `moondream:latest` or `gemma2:2b`)
- **Multimodal Support**: Visual reasoning with `moondream:latest` via image attachment & paste
- **Database**: SQLite with `@libsql/client` (`workbench.db`)
- **Styling**: Tailwind CSS v4 + Vanilla CSS Design Tokens
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **State Management**: Zustand with persistent storage

## Getting Started

### Prerequisites

1. Install [Ollama](https://ollama.com/) and pull the local Gemma 2 model:
   ```bash
   ollama run gemma2:2b
   ```

2. Clone this repository:
   ```bash
   git clone https://github.com/prajapatikamal830-png/ai-workbench.git
   cd ai-workbench
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## License

Confidential & Proprietary - Built for Sovereign Industrial Computing.
