chrome.commands.onCommand.addListener((command) => {
  if (command === "execute-paste") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          function: runKeystrokeSimulation,
        });
      }
    });
  }
});

async function runKeystrokeSimulation() {
  try {
    const text = await navigator.clipboard.readText();
    const activeElement = document.activeElement;
    const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    const isTextInput = activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA';
    const isContentEditable = activeElement.isContentEditable;

    if (!isTextInput && !isContentEditable) {
      console.error('Clipboard Keystroker: No active text input or contentEditable element found.');
      return;
    }

    const lines = text.split('\n');

    for (let i = 0; i < lines.length; i++) {
      if (i > 0) {
        if (isTextInput) {
          // --- Logic for <textarea> and <input> ---
          let start = activeElement.selectionStart;
          activeElement.value = activeElement.value.substring(0, start) + "\n " + activeElement.value.substring(activeElement.selectionEnd);
          activeElement.selectionStart = activeElement.selectionEnd = start + 2;
          activeElement.dispatchEvent(new Event('input', { bubbles: true }));
          await delay(50);

          start = activeElement.selectionStart;
          const lineStart = activeElement.value.lastIndexOf('\n', start - 2) + 1;
          activeElement.value = activeElement.value.substring(0, lineStart) + activeElement.value.substring(start);
          activeElement.selectionStart = activeElement.selectionEnd = lineStart;
          activeElement.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          // --- Logic for contentEditable elements ---
          document.execCommand('insertParagraph', false, null);
          await delay(50);
          document.execCommand('insertText', false, ' ');
          await delay(20);
          const selection = window.getSelection();
          if (selection) {
            selection.modify('extend', 'backward', 'lineboundary');
            selection.deleteFromDocument();
          }
        }
        await delay(20);
      }

      // --- Type the line content ---
      const line = lines[i];
      for (const char of line) {
        const content = (char === '\t') ? '    ' : char;
        if (isTextInput) {
          const start = activeElement.selectionStart;
          activeElement.value = activeElement.value.substring(0, start) + content + activeElement.value.substring(activeElement.selectionEnd);
          activeElement.selectionStart = activeElement.selectionEnd = start + content.length;
          activeElement.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          document.execCommand('insertText', false, content);
        }
        await delay(35); // Human-like typing delay
      }
    }
  } catch (error) {
    console.error('Clipboard Keystroker: An error occurred.', error);
  }
}


