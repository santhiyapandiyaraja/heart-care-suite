import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { HeartResult, HeartInput } from "./heart-model";

export function exportPredictionPdf(r: HeartResult & { input: HeartInput; patientName: string; savedAt: string }) {
  const doc = new jsPDF();
  const pct = Math.round(r.probability * 100);

  doc.setFillColor(30, 90, 200);
  doc.rect(0, 0, 210, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text("HeartCare Clinical Report", 14, 15);
  doc.setFontSize(10);
  doc.text("AI-powered heart disease risk assessment", 14, 23);

  doc.setTextColor(30, 30, 30);
  doc.setFontSize(11);
  doc.text(`Patient: ${r.patientName}`, 14, 44);
  doc.text(`Date: ${new Date(r.savedAt).toLocaleString()}`, 14, 51);
  doc.text(`Model: ${r.modelVersion}`, 14, 58);

  doc.setFontSize(14);
  doc.setTextColor(30, 90, 200);
  doc.text(`Risk Score: ${pct}% (${r.riskLevel.toUpperCase()})`, 14, 72);
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 30);
  doc.text(`Confidence: ${Math.round(r.confidence * 100)}%`, 14, 79);
  doc.text(`Prediction: ${r.prediction === 1 ? "Heart Disease Risk" : "Normal"}`, 14, 86);

  autoTable(doc, {
    startY: 96,
    head: [["Clinical Parameter", "Value"]],
    body: [
      ["Age", r.input.age],
      ["Sex", r.input.sex === 1 ? "Male" : "Female"],
      ["Chest Pain Type", r.input.cp],
      ["Resting BP", `${r.input.trestbps} mm Hg`],
      ["Cholesterol", `${r.input.chol} mg/dl`],
      ["Fasting BS > 120", r.input.fbs === 1 ? "Yes" : "No"],
      ["Resting ECG", r.input.restecg],
      ["Max Heart Rate", r.input.thalach],
      ["Exercise Angina", r.input.exang === 1 ? "Yes" : "No"],
      ["Oldpeak", r.input.oldpeak],
      ["ST Slope", r.input.slope],
      ["Major Vessels", r.input.ca],
      ["Thalassemia", r.input.thal],
    ],
    headStyles: { fillColor: [30, 90, 200] },
    styles: { fontSize: 10 },
  });

  const y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.setTextColor(30, 90, 200);
  doc.text("Recommendation", 14, y);
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 30);
  doc.text(doc.splitTextToSize(r.recommendation, 180), 14, y + 7);

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text("For clinical decision support only — not a substitute for medical diagnosis.", 14, 285);

  doc.save(`heartcare-${r.patientName.replace(/\s+/g, "-")}-${Date.now()}.pdf`);
}
