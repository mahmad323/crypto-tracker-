const fs = require('fs');
const { Document, Paragraph, TextRun, HeadingLevel } = require('docx');
const { Packer } = require('docx');

async function convertMarkdownToDocx() {
    // Read the markdown file
    const markdownContent = fs.readFileSync('TECHNICAL_DOCUMENTATION.md', 'utf8');
    
    // Parse markdown content (simplified parser for this example)
    const lines = markdownContent.split('\n');
    const docElements = [];
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Skip empty lines
        if (line.trim() === '') {
            continue;
        }
        
        // Handle headings
        if (line.startsWith('# ')) {
            docElements.push(new Paragraph({
                text: line.substring(2),
                heading: HeadingLevel.HEADING_1,
            }));
        } else if (line.startsWith('## ')) {
            docElements.push(new Paragraph({
                text: line.substring(3),
                heading: HeadingLevel.HEADING_2,
            }));
        } else if (line.startsWith('### ')) {
            docElements.push(new Paragraph({
                text: line.substring(4),
                heading: HeadingLevel.HEADING_3,
            }));
        } else if (line.startsWith('#### ')) {
            docElements.push(new Paragraph({
                text: line.substring(5),
                heading: HeadingLevel.HEADING_4,
            }));
        }
        // Handle lists
        else if (line.startsWith('- ')) {
            docElements.push(new Paragraph({
                text: line.substring(2),
                bullet: { level: 0 },
            }));
        }
        // Handle code blocks - skip for simplicity
        else if (line.startsWith('```')) {
            // Skip code blocks in this simple implementation
            continue;
        }
        // Handle regular paragraphs
        else {
            // Simple text processing
            let text = line;
            // Remove markdown bold
            text = text.replace(/\*\*(.*?)\*\*/g, '$1');
            // Remove markdown italic
            text = text.replace(/\*(.*?)\*/g, '$1');
            // Remove markdown links but keep text
            text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
            
            docElements.push(new Paragraph({
                text: text,
                spacing: { after: 200 },
            }));
        }
    }
    
    // Create the document
    const doc = new Document({
        sections: [{
            properties: {},
            children: docElements,
        }],
    });
    
    // Write the document to a file
    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync('TECHNICAL_DOCUMENTATION.docx', buffer);
    
    console.log('Document converted to TECHNICAL_DOCUMENTATION.docx');
}

convertMarkdownToDocx().catch(console.error);