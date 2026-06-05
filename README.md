# iDescribe Agent — AI-Powered Agent Analyzer & Visualizer

Analyze, visualize, and document AI agent architectures with intelligent insights powered by GPT-4o.

## Key Features

- **AI-Powered Analysis** — Automatically parses agent configurations (Markdown, YAML, JSON) and extracts capabilities, dependencies, and relationships using GPT-4o
- **Dual-Mode Visualization** — Interactive 2D flow diagrams (ReactFlow) and immersive 3D force-directed graphs (Three.js) for exploring agent ecosystems
- **Health & Risk Assessment** — AI-generated architecture health metrics with connectivity scoring, bottleneck detection, and executive reports
- **Zero-Config Upload & Export** — Drag-and-drop folder/ZIP upload with one-click export to Markdown, DOCX, and PDF

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| 2D Visualization | ReactFlow |
| 3D Visualization | React Three Fiber, Three.js, Drei |
| State Management | Zustand |
| Backend | Express, Node.js, TypeScript |
| AI | OpenAI GPT-4o |
| File Parsing | gray-matter, js-yaml, unzipper |
| Export | docx, pdf-lib |

## Getting Started

### Prerequisites

- Node.js 18+
- OpenAI API key

### Installation

```bash
# Clone the repo
git clone <repo-url>
cd iDescribeAgent

# Install dependencies (root, client, server)
npm install
cd client && npm install
cd ../server && npm install
cd ..
```

### Configuration

Create a `.env` file in the root directory:

```env
OPENAI_API_KEY=your-api-key-here
OPENAI_MODEL=gpt-4o
PORT=3001
```

### Running

```bash
node start.mjs
```

This starts both the backend (port 3001) and frontend (port 5173).

Open http://127.0.0.1:5173 in your browser.

## Usage

1. **Upload** — Drop a folder or ZIP containing agent definition files (.md, .yaml, .yml, .json, .txt)
2. **Analyze** — AI parses and identifies agents, subagents, tools, workflows, and external services
3. **Visualize** — Switch between 2D architecture diagrams and 3D interactive graphs
4. **Explore** — Click nodes for details, search components, animate workflows, view health metrics
5. **Export** — Download architecture documentation as Markdown, DOCX, or PDF

## Project Structure

```
iDescribeAgent/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # UI & 3D visualization components
│   │   ├── pages/          # Route pages (Upload, Analysis, Architecture)
│   │   ├── services/       # API client, graph engine
│   │   └── store/          # Zustand state management
│   └── ...
├── server/                 # Express backend
│   ├── src/
│   │   ├── routes/         # API routes (upload, analyze)
│   │   └── services/       # OpenAI, file parsing, agent detection
│   └── ...
├── start.mjs              # Startup script (both servers)
├── .env                   # Environment variables (not committed)
└── .env.example           # Template for environment variables
```

## License

MIT
