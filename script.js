"use strict";

const canvas = document.getElementById("previewCanvas");
const ctx = canvas.getContext("2d");
const SPEECH_BUBBLE_IMAGE_SRC = "assets/speech-bubble.png";

const controls = {
  text: document.getElementById("textInput"),
  writingMode: document.getElementById("writingMode"),
  fontFamily: document.getElementById("fontFamily"),
  fontSize: document.getElementById("fontSize"),
  fontColor: document.getElementById("fontColor"),
  fontColorText: document.getElementById("fontColorText"),
  positionX: document.getElementById("positionX"),
  positionY: document.getElementById("positionY"),
  fontSizeValue: document.getElementById("fontSizeValue"),
  positionXValue: document.getElementById("positionXValue"),
  positionYValue: document.getElementById("positionYValue"),
  status: document.getElementById("statusMessage"),
  centerButton: document.getElementById("centerButton"),
  downloadButton: document.getElementById("downloadButton")
};

const speechBubbleImage = new Image();
let bubbleImageReady = false;
let bubbleImageFailed = false;

function drawBackground(context) {
  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#f9fbff");
  gradient.addColorStop(1, "#e9edff");
  context.fillStyle = gradient;
  // context.fillRect(0, 0, canvas.width, canvas.height);

  context.save();
  context.globalAlpha = 0.55;
  //for (let i = 0; i < 14; i += 1) {
  //  context.beginPath();
  //  context.fillStyle = i % 2 === 0 ? "#d9dcff" : "#fff0df";
  //  const x = 45 + ((i * 163) % 850);
  //  const y = 32 + ((i * 97) % 550);
  //  const radius = 8 + (i % 4) * 5;
  //  context.arc(x, y, radius, 0, Math.PI * 2);
  //  context.fill();
  //}
  context.restore();
}

function drawBubbleImage(context) {
  if (bubbleImageReady) {
    context.drawImage(speechBubbleImage, 0, 0, canvas.width, canvas.height);
    return;
  }

  context.save();
  context.fillStyle = bubbleImageFailed ? "#c62828" : "#657085";
  context.font = "600 24px sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(
    bubbleImageFailed ? "フキダシ画像を読み込めませんでした" : "フキダシ画像を読み込み中…",
    canvas.width / 2,
    canvas.height / 2
  );
  context.restore();
}

function getFontString() {
  const size = Number(controls.fontSize.value);
  return `700 ${size}px ${controls.fontFamily.value}`;
}

function drawHorizontalText(context, text, x, y, fontSize) {
  const lines = text.split("\n");
  const lineHeight = fontSize * 1.35;
  const startY = y - ((lines.length - 1) * lineHeight) / 2;

  lines.forEach((line, index) => {
    context.fillText(line, x, startY + index * lineHeight);
  });
}

function splitVerticalColumns(text) {
  return text.split("\n").map((line) => Array.from(line));
}

function drawVerticalText(context, text, x, y, fontSize) {
  const columns = splitVerticalColumns(text);
  const charHeight = fontSize * 1.08;
  const columnGap = fontSize * 1.18;
  const totalWidth = Math.max(0, columns.length - 1) * columnGap;
  const firstColumnX = x + totalWidth / 2;

  columns.forEach((characters, columnIndex) => {
    const columnX = firstColumnX - columnIndex * columnGap;
    const totalHeight = Math.max(0, characters.length - 1) * charHeight;
    const startY = y - totalHeight / 2;

    characters.forEach((character, characterIndex) => {
      context.save();
      context.translate(columnX, startY + characterIndex * charHeight);
      if (/[ー…‥―]/.test(character)) {
        context.rotate(Math.PI / 2);
      }
      context.fillText(character, 0, 0);
      context.restore();
    });
  });
}

function drawText(context) {
  if (!bubbleImageReady) {
    return;
  }

  const text = controls.text.value || " ";
  const x = Number(controls.positionX.value);
  const y = Number(controls.positionY.value);
  const fontSize = Number(controls.fontSize.value);

  context.save();
  context.font = getFontString();
  context.fillStyle = controls.fontColor.value;
  context.textAlign = "center";
  context.textBaseline = "middle";

  if (controls.writingMode.value === "vertical") {
    drawVerticalText(context, text, x, y, fontSize);
  } else {
    drawHorizontalText(context, text, x, y, fontSize);
  }

  context.restore();
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground(ctx);
  drawBubbleImage(ctx);
  drawText(ctx);

  controls.fontSizeValue.value = controls.fontSize.value;
  controls.positionXValue.value = controls.positionX.value;
  controls.positionYValue.value = controls.positionY.value;
}

function setStatus(message, isError = false) {
  controls.status.textContent = message;
  controls.status.style.color = isError ? "#c62828" : "#4b5563";
}

function syncColorFromPicker() {
  controls.fontColorText.value = controls.fontColor.value.toUpperCase();
  render();
}

function syncColorFromText() {
  const value = controls.fontColorText.value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(value)) {
    controls.fontColor.value = value;
    setStatus("");
    render();
  } else {
    setStatus("カラーコードは #000000 の形式で入力してください。", true);
  }
}

function downloadPng() {
  if (!bubbleImageReady) {
    setStatus("フキダシ画像の読み込み完了後にお試しください。", true);
    return;
  }

  render();

  // 出力専用Canvasを毎回新規作成し、過去のtaint状態を引き継がないようにします。
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = canvas.width;
  exportCanvas.height = canvas.height;
  const exportContext = exportCanvas.getContext("2d");

  if (!exportContext) {
    setStatus("画像出力用のCanvasを作成できませんでした。", true);
    return;
  }

  drawBackground(exportContext);
  drawBubbleImage(exportContext);
  drawText(exportContext);

  try {
    exportCanvas.toBlob((blob) => {
      if (!blob) {
        setStatus("画像の生成に失敗しました。", true);
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "speech-bubble.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("PNG画像をダウンロードしました。");
    }, "image/png");
  } catch (error) {
    console.error(error);
    setStatus("画像を安全に出力できませんでした。ページを再読み込みしてから、画像選択欄でフキダシ画像を選び直してください。", true);
  }
}

[
  controls.text,
  controls.writingMode,
  controls.fontFamily,
  controls.fontSize,
  controls.positionX,
  controls.positionY
].forEach((element) => {
  element.addEventListener("input", render);
  element.addEventListener("change", render);
});

controls.fontColor.addEventListener("input", syncColorFromPicker);
controls.fontColorText.addEventListener("change", syncColorFromText);
controls.fontColorText.addEventListener("blur", syncColorFromText);

controls.centerButton.addEventListener("click", () => {
  controls.positionX.value = "370";
  controls.positionY.value = "710";
  render();
  setStatus("テキスト位置を中央に戻しました。");
});

controls.downloadButton.addEventListener("click", downloadPng);

//canvas.addEventListener("click", (event) => {
//  const rect = canvas.getBoundingClientRect();
//  const scaleX = canvas.width / rect.width;
//  const scaleY = canvas.height / rect.height;
//  const x = Math.round((event.clientX - rect.left) * scaleX);
//  const y = Math.round((event.clientY - rect.top) * scaleY);

//  controls.positionX.value = String(Math.max(0, Math.min(canvas.width, x)));
//  controls.positionY.value = String(Math.max(0, Math.min(canvas.height, y)));
//  render();
//});

speechBubbleImage.addEventListener("load", () => {
  bubbleImageReady = true;
  bubbleImageFailed = false;
  controls.downloadButton.disabled = false;
  setStatus("");
  render();
});

speechBubbleImage.addEventListener("error", () => {
  bubbleImageReady = false;
  bubbleImageFailed = true;
  controls.downloadButton.disabled = true;
  setStatus(`フキダシ画像（${SPEECH_BUBBLE_IMAGE_SRC}）を読み込めませんでした。`, true);
  render();
});

controls.downloadButton.disabled = true;
render();
speechBubbleImage.src = SPEECH_BUBBLE_IMAGE_SRC;
