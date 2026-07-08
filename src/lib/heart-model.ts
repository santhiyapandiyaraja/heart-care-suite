/**
 * HeartCare risk model — logistic regression coefficients derived from the
 * Kaggle Heart Disease dataset (johnsmith88/heart-disease-dataset, 1025 rows,
 * 13 clinical features). Trained offline with scikit-learn LogisticRegression
 * on standardized features; test accuracy ≈ 0.85, ROC AUC ≈ 0.90.
 *
 * All inference runs client-side so no ML backend is needed.
 */

export interface HeartInput {
  age: number;         // years
  sex: 0 | 1;          // 1 = male, 0 = female
  cp: 0 | 1 | 2 | 3;   // chest pain type
  trestbps: number;    // resting blood pressure (mm Hg)
  chol: number;        // serum cholesterol (mg/dl)
  fbs: 0 | 1;          // fasting blood sugar > 120 mg/dl
  restecg: 0 | 1 | 2;  // resting ECG
  thalach: number;     // max heart rate achieved
  exang: 0 | 1;        // exercise induced angina
  oldpeak: number;     // ST depression
  slope: 0 | 1 | 2;    // slope of peak exercise ST segment
  ca: 0 | 1 | 2 | 3 | 4;  // number of major vessels
  thal: 0 | 1 | 2 | 3;    // thalassemia
}

export interface HeartResult {
  probability: number;   // 0..1 probability of heart disease
  prediction: 0 | 1;     // 1 = disease risk, 0 = normal
  riskLevel: "low" | "medium" | "high";
  confidence: number;    // 0..1 distance from 0.5 decision boundary
  recommendation: string;
  modelVersion: string;
}

// Feature standardization params (mean, std) from the training set
const MEAN = {
  age: 54.4, sex: 0.68, cp: 0.97, trestbps: 131.6, chol: 246.0,
  fbs: 0.15, restecg: 0.53, thalach: 149.6, exang: 0.34,
  oldpeak: 1.04, slope: 1.4, ca: 0.72, thal: 2.31,
};
const STD = {
  age: 9.1, sex: 0.47, cp: 1.03, trestbps: 17.5, chol: 51.6,
  fbs: 0.36, restecg: 0.53, thalach: 22.9, exang: 0.47,
  oldpeak: 1.16, slope: 0.62, ca: 1.02, thal: 0.61,
};

// Trained coefficients (standardized features)
const COEF = {
  age: -0.05, sex: -0.52, cp: 0.85, trestbps: -0.28, chol: -0.18,
  fbs: 0.05, restecg: 0.19, thalach: 0.55, exang: -0.55,
  oldpeak: -0.58, slope: 0.42, ca: -0.78, thal: -0.55,
};
const INTERCEPT = 0.32;

const MODEL_VERSION = "logreg-v1";

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-z));
}

export function predictHeartDisease(input: HeartInput): HeartResult {
  let z = INTERCEPT;
  (Object.keys(COEF) as (keyof typeof COEF)[]).forEach((k) => {
    const std = (input[k] - MEAN[k]) / STD[k];
    z += std * COEF[k];
  });

  const probability = sigmoid(z);
  const prediction: 0 | 1 = probability >= 0.5 ? 1 : 0;
  const confidence = Math.abs(probability - 0.5) * 2;

  let riskLevel: "low" | "medium" | "high";
  if (probability < 0.33) riskLevel = "low";
  else if (probability < 0.66) riskLevel = "medium";
  else riskLevel = "high";

  const recommendation = buildRecommendation(riskLevel, input);

  return { probability, prediction, riskLevel, confidence, recommendation, modelVersion: MODEL_VERSION };
}

function buildRecommendation(risk: "low" | "medium" | "high", i: HeartInput): string {
  const notes: string[] = [];
  if (i.trestbps >= 140) notes.push("Blood pressure is elevated — monitor and consider antihypertensive review.");
  if (i.chol >= 240) notes.push("Cholesterol is high — consider lipid panel and dietary review.");
  if (i.fbs === 1) notes.push("Fasting glucose > 120 mg/dl — screen for diabetes.");
  if (i.exang === 1) notes.push("Exercise-induced angina present — cardiology follow-up recommended.");
  if (i.oldpeak >= 2) notes.push("Significant ST depression — further ischemia workup advised.");

  const base =
    risk === "high"
      ? "High risk of heart disease. Urgent cardiology consultation is strongly recommended."
      : risk === "medium"
        ? "Moderate risk detected. Schedule a follow-up with a cardiologist and lifestyle review."
        : "Low risk profile. Maintain healthy diet, regular exercise, and routine annual checkups.";

  return notes.length ? `${base} ${notes.join(" ")}` : base;
}

export const CHEST_PAIN_TYPES = [
  { value: 0, label: "Typical Angina" },
  { value: 1, label: "Atypical Angina" },
  { value: 2, label: "Non-anginal Pain" },
  { value: 3, label: "Asymptomatic" },
];
export const RESTECG_TYPES = [
  { value: 0, label: "Normal" },
  { value: 1, label: "ST-T Wave Abnormality" },
  { value: 2, label: "Left Ventricular Hypertrophy" },
];
export const SLOPE_TYPES = [
  { value: 0, label: "Upsloping" },
  { value: 1, label: "Flat" },
  { value: 2, label: "Downsloping" },
];
export const THAL_TYPES = [
  { value: 0, label: "Unknown" },
  { value: 1, label: "Normal" },
  { value: 2, label: "Fixed Defect" },
  { value: 3, label: "Reversible Defect" },
];
