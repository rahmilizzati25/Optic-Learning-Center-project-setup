const fs = require("fs");
const path = require("path");

const filePath = path.join(__dirname, "data", "questions.json");
const targetCount = 300;

console.log("Membaca:", filePath);

if (!fs.existsSync(filePath)) {
  throw new Error(`File tidak ditemukan: ${filePath}`);
}

const questions = JSON.parse(fs.readFileSync(filePath, "utf8"));

if (!Array.isArray(questions)) {
  throw new Error("questions.json harus berisi array JSON.");
}

const existingCount = questions.filter(
  q => q && q.moduleId === "angka-optik"
).length;

console.log(`Soal angka-optik saat ini: ${existingCount}`);

if (existingCount >= targetCount) {
  console.log("Jumlah sudah mencapai target; tidak ada perubahan.");
  process.exit(0);
}

const usedIds = new Set(questions.map(q => q && q.id).filter(Boolean));
let nextNumber = 1;

for (const id of usedIds) {
  const match = /^angka-(\d+)$/.exec(id);
  if (match) nextNumber = Math.max(nextNumber, Number(match[1]) + 1);
}

const cases = [];

for (let start = 2; start <= 40; start++) {
  for (let stepCount = 1; stepCount <= 4; stepCount++) {
    for (const direction of ["+", "-"]) {
      const result =
        direction === "+"
          ? start + stepCount
          : start - stepCount;

      if (result >= 1 && result <= 40) {
        cases.push({ start, stepCount, direction, result });
      }
    }
  }
}

for (let i = cases.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [cases[i], cases[j]] = [cases[j], cases[i]];
}

const format = quarterSteps => (quarterSteps * 0.25).toFixed(2);
const needed = targetCount - existingCount;
let added = 0;

for (const item of cases) {
  if (added >= needed) break;

  let id;
  do {
    id = `angka-${String(nextNumber++).padStart(3, "0")}`;
  } while (usedIds.has(id));

  usedIds.add(id);

  const otherValues = [];
  for (let value = 1; value <= 40; value++) {
    if (value !== item.result) otherValues.push(value);
  }

  otherValues.sort(
    (a, b) =>
      Math.abs(a - item.result) - Math.abs(b - item.result)
  );

  const optionValues = [
    ...otherValues.slice(0, 3),
    item.result
  ];

  for (let i = optionValues.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [optionValues[i], optionValues[j]] =
      [optionValues[j], optionValues[i]];
  }

  const options = [];
  const whyOptions = {};
  let correctAnswer = "";

  optionValues.forEach((value, index) => {
    const optionId = String.fromCharCode(97 + index);
    const text = format(value);

    options.push({ id: optionId, text });

    if (value === item.result) {
      correctAnswer = optionId;
    } else {
      whyOptions[optionId] =
        `${text} bukan hasil yang tepat. Hitung kembali perubahan dalam langkah 0.25.`;
    }
  });

  const startText = format(item.start);
  const amountText = format(item.stepCount);
  const resultText = format(item.result);
  const isAddition = item.direction === "+";
  const steps = [`Mulai dari ${startText}.`];
  let current = item.start;

  for (let i = 0; i < item.stepCount; i++) {
    current += isAddition ? 1 : -1;
    steps.push(
      `${isAddition ? "Naik" : "Turun"} satu langkah: ${format(current)}.`
    );
  }

  steps.push(`Hasil akhirnya adalah ${resultText}.`);

  questions.push({
    id,
    moduleId: "angka-optik",
    category: "perhitungan",
    difficulty: item.stepCount <= 2 ? "mudah" : "menengah",
    question:
      `Berapa hasil ${startText} ${item.direction} ${amountText} ` +
      "jika dihitung dengan langkah 0.25?",
    options,
    correctAnswer,
    explanation:
      `${startText} ${isAddition ? "ditambah" : "dikurangi"} ` +
      `${amountText} = ${resultText}.`,
    whyOptions,
    steps,
    tip: "Hitung satu langkah 0.25 setiap kali agar tidak melompat."
  });

  added++;
}

if (added < needed) {
  throw new Error(
    `Hanya berhasil membuat ${added} soal baru; target belum tercapai.`
  );
}

const output = JSON.stringify(questions, null, 2) + "\n";
JSON.parse(output);

const timestamp = new Date()
  .toISOString()
  .replace(/[:.]/g, "-");

const backupPath = filePath.replace(
  /\.json$/,
  `.json.backup-${timestamp}`
);

fs.copyFileSync(filePath, backupPath);
fs.writeFileSync(filePath, output, "utf8");

const finalCount = questions.filter(
  q => q && q.moduleId === "angka-optik"
).length;

console.log(`Berhasil menambahkan ${added} soal.`);
console.log(`Jumlah akhir soal angka-optik: ${finalCount}`);
console.log(`Cadangan file lama: ${backupPath}`);