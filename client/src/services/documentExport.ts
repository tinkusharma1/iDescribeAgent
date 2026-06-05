import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { AgentAnalysis, AnalyzedAgent } from '../types';

// ==================== MARKDOWN EXPORT ====================

export function exportToMarkdown(analysis: AgentAnalysis) {
  let md = `# Agent Analysis Report\n\n`;
  md += `## Overview\n\n`;
  md += `- **Total Agents:** ${analysis.statistics.totalAgents}\n`;
  md += `- **Sub-Agents:** ${analysis.statistics.totalSubagents}\n`;
  md += `- **Tools:** ${analysis.statistics.totalTools}\n`;
  md += `- **Workflows:** ${analysis.statistics.totalWorkflows}\n`;
  md += `- **Most Connected:** ${analysis.statistics.mostConnected}\n\n`;
  md += `---\n\n`;

  for (const agent of analysis.agents) {
    md += generateAgentMarkdown(agent);
    md += `\n---\n\n`;
  }

  // Architecture
  md += `## Architecture\n\n`;
  md += `${analysis.architecture.description}\n\n`;

  downloadFile(md, 'agent-analysis.md', 'text/markdown');
}

function generateAgentMarkdown(agent: AnalyzedAgent): string {
  let md = `## ${agent.name}\n\n`;
  md += `**Type:** ${agent.type} | **Confidence:** ${agent.confidenceScore}/5\n\n`;
  md += `### What is this Agent?\n\n${agent.description}\n\n`;
  md += `### Purpose\n\n${agent.purpose}\n\n`;
  
  md += `### Responsibilities\n\n`;
  agent.responsibilities.forEach(r => { md += `- ${r}\n`; });
  md += `\n`;

  md += `### Inputs\n\n`;
  agent.inputs.forEach(i => { md += `- ${i}\n`; });
  md += `\n`;

  md += `### Outputs\n\n`;
  agent.outputs.forEach(o => { md += `- ${o}\n`; });
  md += `\n`;

  if (agent.tools.length > 0) {
    md += `### Tools Used\n\n`;
    agent.tools.forEach(t => { md += `- ${t}\n`; });
    md += `\n`;
  }

  if (agent.dependencies.length > 0) {
    md += `### Dependencies\n\n`;
    agent.dependencies.forEach(d => { md += `- ${d}\n`; });
    md += `\n`;
  }

  if (agent.workflowSummary.length > 0) {
    md += `### Workflow\n\n`;
    agent.workflowSummary.forEach((s, i) => { md += `${i + 1}. ${s}\n`; });
    md += `\n`;
  }

  if (agent.exampleUsage) {
    md += `### Example Usage\n\n\`\`\`\n${agent.exampleUsage}\n\`\`\`\n\n`;
  }

  return md;
}

// ==================== DOCX EXPORT ====================

export async function exportToDocx(analysis: AgentAnalysis) {
  const sections: Paragraph[] = [];

  // Title
  sections.push(
    new Paragraph({
      text: 'Agent Analysis Report',
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
    })
  );

  sections.push(new Paragraph({ text: '' }));

  // Statistics
  sections.push(new Paragraph({ text: 'Overview', heading: HeadingLevel.HEADING_1 }));
  sections.push(new Paragraph({ children: [new TextRun({ text: `Total Agents: ${analysis.statistics.totalAgents}`, bold: true })] }));
  sections.push(new Paragraph({ children: [new TextRun({ text: `Sub-Agents: ${analysis.statistics.totalSubagents}` })] }));
  sections.push(new Paragraph({ children: [new TextRun({ text: `Tools: ${analysis.statistics.totalTools}` })] }));
  sections.push(new Paragraph({ children: [new TextRun({ text: `Workflows: ${analysis.statistics.totalWorkflows}` })] }));
  sections.push(new Paragraph({ text: '' }));

  // Agents
  for (const agent of analysis.agents) {
    sections.push(new Paragraph({ text: agent.name, heading: HeadingLevel.HEADING_1 }));
    sections.push(new Paragraph({ children: [new TextRun({ text: `Type: ${agent.type} | Confidence: ${agent.confidenceScore}/5`, italics: true })] }));
    sections.push(new Paragraph({ text: '' }));

    sections.push(new Paragraph({ text: 'Description', heading: HeadingLevel.HEADING_2 }));
    sections.push(new Paragraph({ text: agent.description }));
    sections.push(new Paragraph({ text: '' }));

    sections.push(new Paragraph({ text: 'Purpose', heading: HeadingLevel.HEADING_2 }));
    sections.push(new Paragraph({ text: agent.purpose }));
    sections.push(new Paragraph({ text: '' }));

    sections.push(new Paragraph({ text: 'Responsibilities', heading: HeadingLevel.HEADING_2 }));
    agent.responsibilities.forEach(r => {
      sections.push(new Paragraph({ text: `• ${r}` }));
    });
    sections.push(new Paragraph({ text: '' }));

    if (agent.tools.length > 0) {
      sections.push(new Paragraph({ text: 'Tools', heading: HeadingLevel.HEADING_2 }));
      agent.tools.forEach(t => {
        sections.push(new Paragraph({ text: `• ${t}` }));
      });
      sections.push(new Paragraph({ text: '' }));
    }

    if (agent.workflowSummary.length > 0) {
      sections.push(new Paragraph({ text: 'Workflow', heading: HeadingLevel.HEADING_2 }));
      agent.workflowSummary.forEach((s, i) => {
        sections.push(new Paragraph({ text: `${i + 1}. ${s}` }));
      });
      sections.push(new Paragraph({ text: '' }));
    }
  }

  const doc = new Document({
    sections: [{ children: sections }],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, 'agent-analysis.docx');
}

// ==================== PDF EXPORT ====================

export async function exportToPdf(analysis: AgentAnalysis) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage();
  const { width, height } = page.getSize();
  let y = height - 50;
  const margin = 50;
  const lineHeight = 16;
  const maxWidth = width - 2 * margin;

  function addText(text: string, size: number = 11, bold: boolean = false) {
    if (y < 60) {
      page = pdfDoc.addPage();
      y = height - 50;
    }
    page.drawText(text.slice(0, 90), {
      x: margin,
      y,
      size,
      font: bold ? boldFont : font,
      color: rgb(0.06, 0.09, 0.16),
    });
    y -= lineHeight + (size > 14 ? 8 : 2);
  }

  function addSpace() {
    y -= 10;
  }

  // Title
  addText('Agent Analysis Report', 22, true);
  addSpace();

  // Stats
  addText('Overview', 16, true);
  addText(`Total Agents: ${analysis.statistics.totalAgents}`);
  addText(`Sub-Agents: ${analysis.statistics.totalSubagents}`);
  addText(`Tools: ${analysis.statistics.totalTools}`);
  addText(`Workflows: ${analysis.statistics.totalWorkflows}`);
  addSpace();

  // Agents
  for (const agent of analysis.agents) {
    addText(agent.name, 16, true);
    addText(`Type: ${agent.type} | Confidence: ${agent.confidenceScore}/5`, 10);
    addSpace();
    addText(agent.description);
    addSpace();

    if (agent.responsibilities.length > 0) {
      addText('Responsibilities:', 11, true);
      agent.responsibilities.forEach(r => addText(`  • ${r}`, 10));
      addSpace();
    }

    if (agent.tools.length > 0) {
      addText('Tools:', 11, true);
      addText(`  ${agent.tools.join(', ')}`, 10);
      addSpace();
    }

    addSpace();
  }

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes as unknown as BlobPart], { type: 'application/pdf' });
  downloadBlob(blob, 'agent-analysis.pdf');
}

// ==================== HELPERS ====================

function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  downloadBlob(blob, filename);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
