/**
 * Fetches the content of a URL and extracts the main article text.
 * This uses a public CORS proxy to bypass browser security restrictions.
 * @param url The URL of the article to scrape.
 * @returns The cleaned text content of the article.
 * @throws An error if the fetch fails or if the content cannot be parsed.
 */
export const fetchArticleContentFromURL = async (url: string): Promise<string> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000); // Batas waktu 20 detik

    try {
        // Use the allorigins.win proxy to fetch the HTML content of the provided URL.
        const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        const response = await fetch(proxyUrl, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`Gagal mengambil konten: ${response.statusText}`);
        }
        
        const data = await response.json();
        const html = data.contents;

        if (!html) {
            throw new Error("Tidak dapat mengekstrak konten HTML dari respons proxy.");
        }
        
        const doc = new DOMParser().parseFromString(html, 'text/html');

        // Logic adapted from the Python scraper: prioritize meta tags and specific content blocks.
        const titleTag = doc.querySelector('meta[property="og:title"], meta[name="twitter:title"]');
        const title = titleTag ? titleTag.getAttribute('content')?.trim() : (doc.querySelector('h1')?.textContent?.trim() || doc.title.trim());
        
        const descTag = doc.querySelector('meta[property="og:description"], meta[name="description"]');
        const description = descTag ? descTag.getAttribute('content')?.trim() : null;


        const selectors = ['article', '.post-content', '.article-body', '.story-content', 'main[role="main"]', '#content', 'main'];
        let articleBody: HTMLElement | null = null;
        for (const selector of selectors) {
            articleBody = doc.querySelector(selector);
            if (articleBody) break;
        }

        if (!articleBody) {
            articleBody = doc.body;
        }

        // Remove common non-content elements.
        const elementsToRemove = articleBody.querySelectorAll('script, style, nav, header, footer, aside, .ad, .advertisement, .sidebar, form, button, input, noscript, link, iframe, [class*="share"], [id*="share"], [class*="comment"], [id*="comment"]');
        elementsToRemove.forEach(el => el.remove());

        // Extract content intelligently by joining title, description, paragraphs, and headings.
        const contentBlocks: string[] = [];
        if (title) {
            contentBlocks.push(title);
        }
        if (description) {
            contentBlocks.push(description);
        }

        const textElements = articleBody.querySelectorAll('p, h2, h3, h4, li');
        textElements.forEach(el => {
            const text = (el as HTMLElement).innerText?.trim();
            // Hindari duplikasi deskripsi jika sudah termasuk dalam konten
            if (text && (!description || !description.includes(text))) {
                contentBlocks.push(text);
            }
        });

        let intelligentText = contentBlocks.join('\n\n');
        
        // Fallback: if intelligent extraction yields little, use the broader innerText method.
        const fallbackText = articleBody.innerText.trim();
        if (intelligentText.length < 200 && fallbackText.length > intelligentText.length) {
             intelligentText = fallbackText;
        }

        if (!intelligentText) {
             throw new Error("Tidak ada konten teks yang dapat diekstrak dari artikel.");
        }
        
        return intelligentText;

    } catch (error) {
        clearTimeout(timeoutId);
        if (error instanceof Error && error.name === 'AbortError') {
            throw new Error("Gagal mengambil konten: Proses melebihi batas waktu 20 detik.");
        }
        console.error("Error fetching or parsing article:", error);
        if (error instanceof Error) {
            throw error;
        }
        throw new Error("Tidak dapat mengambil atau memproses konten dari URL yang diberikan.");
    }
};