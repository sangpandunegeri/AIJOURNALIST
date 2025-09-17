
import { GoogleGenAI, Type } from "@google/genai";
import type { FactExtractionResult, RewriteAnalysisResult, WritingStyle, Narasumber, GenerateDraftOptions, GenerateRewriteOptions, MetaTagsResult, HumanizationVariation } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Schemas ---

const factExtractionSchema = {
    type: Type.OBJECT,
    properties: {
        who: { type: Type.STRING },
        what: { type: Type.STRING },
        when: { type: Type.STRING },
        where: { type: Type.STRING },
        why: { type: Type.STRING },
        how: { type: Type.STRING },
        narasumber_list: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    nama: { type: Type.STRING },
                    gelar: { type: Type.STRING },
                    jabatan: { type: Type.STRING },
                    dialog: { type: Type.STRING }
                },
                required: ['nama', 'jabatan', 'dialog']
            }
        }
    },
    required: ['who', 'what', 'when', 'where', 'why', 'how', 'narasumber_list']
};

const rewriteAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        kata_kunci_utama: { type: Type.STRING },
        rekomendasi_seo: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        }
    },
    required: ['kata_kunci_utama', 'rekomendasi_seo']
};

const metaTagsSchema = {
    type: Type.OBJECT,
    properties: {
        meta_title: {
            type: Type.STRING,
            description: 'Judul meta yang menarik dan dioptimalkan untuk SEO, di bawah 60 karakter.'
        },
        meta_description: {
            type: Type.STRING,
            description: 'Deskripsi meta yang persuasif, di bawah 160 karakter.'
        }
    },
    required: ['meta_title', 'meta_description']
};

const humanizationSchema = {
    type: Type.OBJECT,
    properties: {
        variations: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    style_name: { type: Type.STRING, description: "Nama gaya penulisan, misal: 'Lebih Naratif' atau 'Tegas & Faktual'." },
                    content: { type: Type.STRING, description: "Konten artikel dalam format HTML." }
                },
                required: ['style_name', 'content']
            }
        }
    },
    required: ['variations']
};


// --- API Functions ---

export const extractFacts = async (text: string): Promise<FactExtractionResult> => {
    const prompt = `Anda adalah asisten jurnalis. Ekstrak informasi 5W+1H dan detail untuk hingga dua narasumber utama dari teks berita berikut. Berikan output JSON. Kunci untuk narasumber harus berupa array objek bernama "narasumber_list", di mana setiap objek memiliki kunci: "nama", "gelar", "jabatan", "dialog". Isi dengan string kosong jika tidak ditemukan. Teks: "${text}"`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: factExtractionSchema,
        },
    });
    
    return JSON.parse(response.text.trim()) as FactExtractionResult;
};

export const generateDraft = async (options: GenerateDraftOptions): Promise<string> => {
    const { style, sourceText, facts, sources } = options;

    const hasFacts = facts && Object.values(facts).some(f => f?.trim());
    const hasSources = sources && sources.length > 0 && sources.some(s => s.nama && s.dialog);

    if (!hasFacts && !hasSources && !sourceText?.trim()) {
        throw new Error("Tidak ada data yang cukup untuk membuat draf. Harap berikan fakta, narasumber, atau teks referensi.");
    }
    
    let prompt = `Anda adalah seorang jurnalis profesional dengan gaya penulisan "${style}". Buat artikel berita lengkap berdasarkan informasi yang diberikan.`;

    // Determine the factual basis
    if (hasFacts) {
        prompt += `
        
        Gunakan **fakta wajib (5W+1H)** berikut sebagai dasar utama cerita:
        - Who: ${facts.who || 'N/A'}
        - What: ${facts.what || 'N/A'}
        - When: ${facts.when || 'N/A'}
        - Where: ${facts.where || 'N/A'}
        - Why: ${facts.why || 'N/A'}
        - How: ${facts.how || 'N/A'}`;
    } else if (sourceText?.trim()) {
        prompt += `
        
        Gunakan **teks referensi** berikut sebagai dasar utama cerita:
        "${sourceText}"`;
    }

    // Add sources if available
    if (hasSources) {
        prompt += `

        Sertakan **kutipan wajib dari narasumber** berikut secara akurat dalam artikel:
        ${JSON.stringify(sources)}`;
    } else {
        prompt += `
        
        Jangan membuat atau mengarang kutipan narasumber.`;
    }
    
    prompt += `

    **Instruksi Kualitas & Format (WAJIB DIIKUTI):**
    1.  Gunakan format HTML (<h1> untuk judul, <h2> untuk subjudul jika perlu, dan <p> untuk paragraf).
    2.  Pastikan alur tulisan baik, tidak kaku, dan sesuai kaidah jurnalistik.
    3.  Kembalikan HANYA kode HTML artikelnya, tanpa penjelasan tambahan.`;

    const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
    return response.text.trim();
};


export const humanizeArticle = async (htmlContent: string): Promise<HumanizationVariation[]> => {
    const prompt = `Anda adalah seorang editor ahli dari media berita terkemuka. Tugas Anda adalah "menghumanisasi" draf berita HTML berikut agar lolos deteksi AI dan memiliki kualitas jurnalistik tinggi.

    **Draf Asli:**
    ${htmlContent}

    **Instruksi Humanisasi (WAJIB DIIKUTI SECARA KETAT):**
    1.  **Struktur & Alur:** Terapkan struktur piramida terbalik.
    2.  **Ritme Kalimat Dinamis:** Campurkan kalimat pendek dan panjang.
    3.  **Fokus pada Kutipan:** Bangun narasi di sekitar kutipan.
    4.  **Jaga Integritas Absolut:** JANGAN PERNAH mengubah fakta, data, angka, nama, jabatan, atau kutipan.
    5.  **Struktur HTML:** Pertahankan struktur HTML asli (h1, h2, p).

    **Instruksi Variasi (WAJIB DIIKUTI):**
    Buat **DUA** versi humanisasi yang berbeda:
    1.  **Versi A (Naratif & Mengalir):** Gaya yang lebih bercerita, menggunakan transisi yang mulus dan bahasa yang sedikit lebih deskriptif.
    2.  **Versi B (Tegas & Faktual):** Gaya yang sangat to-the-point, menggunakan kalimat-kalimat pendek dan langsung ke inti permasalahan, mirip gaya jurnalisme investigatif.

    Kembalikan output dalam format JSON yang ketat sesuai skema. Skema memiliki kunci "variations", yang merupakan array objek. Setiap objek memiliki kunci "style_name" dan "content".`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: humanizationSchema
        }
    });
    const result = JSON.parse(response.text.trim());
    return result.variations as HumanizationVariation[];
};

export const analyzeReferenceForRewrite = async (text: string): Promise<RewriteAnalysisResult> => {
    const prompt = `Analisis teks berita berikut untuk SEO. Identifikasi satu kata kunci utama dan 4 rekomendasi SEO. Berikan output dalam format JSON yang ketat dengan kunci "kata_kunci_utama" dan "rekomendasi_seo". Teks: "${text}"`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: rewriteAnalysisSchema,
        },
    });
    return JSON.parse(response.text.trim()) as RewriteAnalysisResult;
};

export const generateRewrite = async (options: GenerateRewriteOptions): Promise<string> => {
    const { originalText, seoData, style, facts, sources } = options;

    const hasFacts = facts && Object.values(facts).some(f => f?.trim());
    const hasSources = sources && sources.length > 0;

    let prompt = `Anda adalah seorang jurnalis ahli SEO dengan gaya penulisan "${style}". Tulis ulang artikel berita berikut dengan sudut pandang baru.

    **Instruksi Wajib:**
    1.  Terapkan data SEO berikut secara ketat: ${JSON.stringify(seoData)}.
    2.  Pertahankan **semua nama narasumber dan kutipan dialog langsung** dari teks asli. Ini adalah aturan absolut.
    3.  Gunakan format HTML (<h1>, <h2>, <p>).`;

    if (hasFacts) {
        prompt += `
    4.  Gunakan **fakta 5W+1H yang sudah diverifikasi** ini sebagai dasar utama cerita, bukan narasi dari teks asli:
        - Who: ${facts.who}
        - What: ${facts.what}
        - When: ${facts.when}
        - Where: ${facts.where}
        - Why: ${facts.why}
        - How: ${facts.how}`;
    }

    if (hasSources) {
        prompt += `
    5.  Pastikan **kutipan wajib dari narasumber terverifikasi** berikut disertakan secara akurat:
        ${JSON.stringify(sources)}`;
    }
    
    if (!hasFacts && !hasSources) {
        prompt += `
    4. Ambil semua informasi faktual dari teks asli di bawah ini.`;
    }

    prompt += `

    **TEKS ASLI (Sumber Kutipan & Konteks):**
    ${originalText}
    
    Kembalikan HANYA kode HTML artikel yang sudah ditulis ulang.`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt
    });
    return response.text.trim();
};

export const generateMetaTags = async (htmlContent: string): Promise<MetaTagsResult> => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    const plainText = tempDiv.textContent || tempDiv.innerText || '';

    const prompt = `Anda adalah seorang spesialis SEO. Berdasarkan konten artikel berikut, buatlah Meta Title yang menarik (di bawah 60 karakter) dan Meta Description yang persuasif (di bawah 160 karakter).
    Fokus pada kata kunci utama dan ajakan untuk mengklik. Output harus dalam format JSON.

    Konten Artikel (potongan):
    "${plainText.substring(0, 4000)}"

    Berikan output JSON dengan kunci "meta_title" dan "meta_description".`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: metaTagsSchema,
        },
    });
    return JSON.parse(response.text.trim()) as MetaTagsResult;
};