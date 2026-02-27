"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand('workbenchToy.addNote', async () => {
        await runAddNoteWizard();
    }));
}
async function runAddNoteWizard() {
    // Step 0: Preconditions
    if (!vscode.workspace.workspaceFolders?.length) {
        vscode.window.showErrorMessage('Open a workspace folder first.');
        return;
    }
    if (!vscode.workspace.isTrusted) {
        vscode.window.showErrorMessage('Workspace is not trusted. Enable trust to modify files.');
        return;
    }
    // Step 1: Gather input (deterministic)
    const noteText = await vscode.window.showInputBox({
        title: 'Step 1/3 — Enter note text',
        prompt: 'What note text should be appended to NOTES.md?',
        placeHolder: 'e.g., Added TVATAR table; inferred semantics; regen ok',
        ignoreFocusOut: true,
        validateInput: (v) => (v.trim().length === 0 ? 'Note cannot be empty' : undefined)
    });
    if (!noteText)
        return;
    // Step 2: Preview (deterministic)
    const line = `- ${new Date().toISOString().slice(0, 10)} | ${noteText.trim()}`;
    const preview = [
        'Step 2/3 — Preview',
        '',
        'This line will be appended to NOTES.md:',
        '',
        line,
        ''
    ].join('\n');
    const choice = await vscode.window.showInformationMessage(preview, { modal: true }, 'Apply', 'Cancel');
    if (choice !== 'Apply')
        return;
    // Step 3: Apply + Verify (deterministic)
    const ok = await appendLineToNotes(line);
    if (!ok)
        return;
    const verifyOk = await verifyNotesFormat();
    if (!verifyOk)
        return;
    vscode.window.showInformationMessage('Done. NOTES.md updated and verified.');
}
async function appendLineToNotes(line) {
    const root = vscode.workspace.workspaceFolders[0].uri;
    const notesUri = vscode.Uri.joinPath(root, 'NOTES.md');
    // Create if missing
    try {
        await vscode.workspace.fs.stat(notesUri);
    }
    catch {
        await vscode.workspace.fs.writeFile(notesUri, new TextEncoder().encode(''));
    }
    const doc = await vscode.workspace.openTextDocument(notesUri);
    const existing = doc.getText();
    const newText = existing.length === 0 || existing.endsWith('\n') ? existing + line + '\n' : existing + '\n' + line + '\n';
    const edit = new vscode.WorkspaceEdit();
    const fullRange = new vscode.Range(doc.positionAt(0), doc.positionAt(existing.length));
    edit.replace(notesUri, fullRange, newText);
    const applied = await vscode.workspace.applyEdit(edit);
    if (!applied) {
        vscode.window.showErrorMessage('Failed to apply edit.');
        return false;
    }
    // Optionally show the file
    await vscode.window.showTextDocument(notesUri, { preview: false });
    return true;
}
async function verifyNotesFormat() {
    const root = vscode.workspace.workspaceFolders[0].uri;
    const notesUri = vscode.Uri.joinPath(root, 'NOTES.md');
    const doc = await vscode.workspace.openTextDocument(notesUri);
    const lines = doc.getText().split(/\r?\n/).filter(l => l.trim().length > 0);
    // Rule: each non-empty line starts with "- "
    const bad = lines
        .map((l, i) => ({ line: l, idx: i + 1 }))
        .filter(x => !x.line.startsWith('- '));
    if (bad.length) {
        vscode.window.showErrorMessage(`Verify failed. Lines not starting with "- ": ${bad.map(b => b.idx).join(', ')}`);
        return false;
    }
    return true;
}
function deactivate() { }
//# sourceMappingURL=extension.js.map