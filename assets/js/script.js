const chatsContainer = document.querySelector('.chats-container');
const promptForm = document.querySelector('.prompt-form');
const promptInput = promptForm.querySelector('.prompt-input');
const suggestions = document.querySelectorAll('.sugestions-item');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const deleteChatsBtn = document.getElementById('delete-chats-btn');
const addFileBtn = document.getElementById('add-file-btn');
const fileInput = document.getElementById('file-input');

let userMessage = "";
let uploadedFileContent = "";
let pendingUpload = null;

const chatHistory = [];

const API_KEY = "AIzaSyCcZRp6OKFIl6tbRPGbTDHElTC0s4Zmulo";
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;


function sendInlineDataToGemini(mimeType, base64Data, instructionText) {
    chatHistory.push({
        role: "user",
        parts: [
            {
                inlineData: {
                    mimeType: mimeType,
                    data: base64Data
                }
            }
        ]
    });

    chatHistory.push({
        role: "user",
        parts: [{ text: instructionText }]
    });

    const fileMsgHTML = `<p class="message-text">📎 ${instructionText}</p>`;
    const fileMsgDiv = createMsgElement(fileMsgHTML, "user-message");
    chatsContainer.appendChild(fileMsgDiv);
    scrollToBottom();

    const botMsgHTML = `
        <img src="assets/icons/gemini-chatbot-logo.svg" class="avatar" alt="">
        <p class="message-text">Analyzing your file...</p>
    `;
    const botMsgDiv = createMsgElement(botMsgHTML, "bot-message", "loading");
    chatsContainer.appendChild(botMsgDiv);
    scrollToBottom();

    generateResponse(botMsgDiv);
}

function arrayBufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}


const createMsgElement = (content, ...classes) => {
    const div = document.createElement('div');
    div.classList.add('message', ...classes);
    div.innerHTML = content;
    return div;
};

const scrollToBottom = () => {
    chatsContainer.scrollTop = chatsContainer.scrollHeight;
};

const simulateTyping = (element, text, delay = 30) => {
    element.textContent = "";
    let index = 0;
    const typing = setInterval(() => {
        if (index < text.length) {
            element.textContent += text[index];
            index++;
        } else {
            clearInterval(typing);
        }
    }, delay);
};

const generateResponse = async (botMsgDiv) => {
    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ contents: chatHistory })
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.error?.message || "Something went wrong");

        const botResponse = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response.";

        botMsgDiv.classList.remove('loading');
        simulateTyping(botMsgDiv.querySelector('.message-text'), botResponse);

        chatHistory.push({
            role: "model",
            parts: [{ text: botResponse }]
        });
    } catch (error) {
        console.error("❌ Error in generateResponse:", error);
        botMsgDiv.classList.remove('loading');
        botMsgDiv.querySelector('.message-text').textContent = "⚠️ Failed to fetch response.";
    } finally {
        scrollToBottom();
    }
};

const handleFormSubmit = (e) => {
    e.preventDefault();
    userMessage = promptInput.value.trim();
    if (!userMessage) return;

    promptInput.value = "";

    const userMsgHTML = `<p class="message-text"></p>`;
    const userMsgDiv = createMsgElement(userMsgHTML, "user-message");
    userMsgDiv.querySelector(".message-text").textContent = userMessage;
    chatsContainer.appendChild(userMsgDiv);
    scrollToBottom();

    chatHistory.push({
        role: "user",
        parts: [{ text: userMessage }]
    });

    const botMsgHTML = `
        <img src="assets/icons/gemini-chatbot-logo.svg" class="avatar" alt="">
        <p class="message-text">Typing...</p>
    `;
    const botMsgDiv = createMsgElement(botMsgHTML, "bot-message", "loading");
    chatsContainer.appendChild(botMsgDiv);
    scrollToBottom();

    generateResponse(botMsgDiv);
};

// Process uploaded filesconst processFile = (file) => {
    const processFile = (file) => {

    const fileType = file.type;
    const fileName = file.name;

    if (!fileType) {
        alert("⚠️ Unknown file type. Cannot process.");
        return;
    }

    const reader = new FileReader();

    reader.onload = (e) => {
        const result = e.target.result;

        let previewContent = "";
        if (fileType.startsWith('image/')) {
            previewContent = `<img src="${result}" alt="${fileName}" class="uploaded-image">`;
        } else {
            previewContent = `<p class="message-text">📎 ${fileName} uploaded. (Ready to send)</p>`;
        }

        const fileMsgDiv = createMsgElement(previewContent + `<button class="send-file-btn">✅ Send to Gemini</button>`, "user-message", "file-preview");
        chatsContainer.appendChild(fileMsgDiv);
        scrollToBottom();

        let base64Data;
        if (fileType.startsWith('image/')) {
            base64Data = result.split(',')[1]; // ambil base64 dari data URL
        } else {
            base64Data = btoa(result); // teks biasa encode ke base64
        }

        pendingUpload = {
            role: "user",
            parts: [
                {
                    inlineData: {
                        mimeType: fileType,
                        data: base64Data
                    }
                }
            ]
        };

        fileMsgDiv.querySelector('.send-file-btn').addEventListener('click', () => {
            if (pendingUpload) {
                chatHistory.push(pendingUpload);

                const botMsgHTML = `
                    <img src="assets/icons/gemini-chatbot-logo.svg" class="avatar" alt="">
                    <p class="message-text">Analyzing your file...</p>
                `;
                const botMsgDiv = createMsgElement(botMsgHTML, "bot-message", "loading");
                chatsContainer.appendChild(botMsgDiv);
                scrollToBottom();

                generateResponse(botMsgDiv);

                pendingUpload = null; // reset
            }
        });
    };

    if (fileType.startsWith('image/')) {
        reader.readAsDataURL(file);
    } else {
        reader.readAsText(file);
    }
};


const handleUploadedContent = (fileName, content) => {
    uploadedFileContent = content;

    const fileMsgHTML = `<p class="message-text">📎 File "${fileName}" processed successfully.</p>`;
    const fileMsgDiv = createMsgElement(fileMsgHTML, "user-message");
    chatsContainer.appendChild(fileMsgDiv);
    scrollToBottom();

    chatHistory.push({
        role: "user",
        parts: [{ text: `Here's the content from uploaded file "${fileName}":\n${uploadedFileContent}` }]
    });

    const botMsgHTML = `
        <img src="assets/icons/gemini-chatbot-logo.svg" class="avatar" alt="">
        <p class="message-text">Analyzing your file...</p>
    `;
    const botMsgDiv = createMsgElement(botMsgHTML, "bot-message", "loading");
    chatsContainer.appendChild(botMsgDiv);
    scrollToBottom();

    generateResponse(botMsgDiv);
};

// Event listeners
promptForm.addEventListener("submit", handleFormSubmit);

suggestions.forEach(item => {
    item.addEventListener('click', () => {
        const text = item.querySelector('.text').textContent;
        promptInput.value = text;
        document.getElementById('send-prompt-btn').click();
    });
});

themeToggleBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-mode');
    themeToggleBtn.textContent = document.body.classList.contains('light-mode') ? 'dark_mode' : 'light_mode';
});

deleteChatsBtn.addEventListener('click', () => {
    chatsContainer.innerHTML = '';
    chatHistory.length = 0;
    console.log('🗑️ All chats deleted.');
});

addFileBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', () => {
    const file = fileInput.files[0];
    if (!file) return;

    const fileType = file.type;
    const fileName = file.name;

    const reader = new FileReader();

    reader.onload = (e) => {
        let previewHTML = "";

        if (fileType.startsWith('image/')) {
            // Kalau gambar, tampilin preview gambar
            previewHTML = `
                <img src="${e.target.result}" alt="${fileName}" class="uploaded-image-preview">
                <p class="message-text">📎 "${fileName}" - Image Preview</p>
                <button class="send-file-btn">✅ Send to Gemini</button>
            `;
        } else {
            // Kalau file lain, tampilin nama file aja
            previewHTML = `
                <p class="message-text">📄 "${fileName}" uploaded. Ready to send?</p>
                <button class="send-file-btn">✅ Send to Gemini</button>
            `;
        }

        const filePreviewDiv = createMsgElement(previewHTML, "user-message", "file-preview");
        chatsContainer.appendChild(filePreviewDiv);
        scrollToBottom();

        // Save pending upload (simpan base64 data untuk nanti dikirim pas klik)
        pendingUpload = {
            fileType,
            fileName,
            base64Data: e.target.result.split(',')[1] // ambil base64 nya
        };

        // Attach event click ke tombol Send
        filePreviewDiv.querySelector('.send-file-btn').addEventListener('click', () => {
            if (pendingUpload) {
                sendInlineDataToGemini(
                    pendingUpload.fileType,
                    pendingUpload.base64Data,
                    `📎 File uploaded: ${pendingUpload.fileName}`
                );
                pendingUpload = null; // Clear pending
            }
        });
    };

    // Baca file
    if (fileType.startsWith('image/')) {
        reader.readAsDataURL(file);
    } else {
        reader.readAsDataURL(file); // Semua file dibaca base64 aja sekalian biar simpel preview-nya
    }
});
