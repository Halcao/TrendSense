import { RSSItem, FeedSource } from '../types';

const CORS_PROXY = 'https://api.allorigins.win/get?url=';

export const fetchRSSFeed = async (source: FeedSource): Promise<RSSItem[]> => {
  try {
    const encodedUrl = encodeURIComponent(source.url);
    const response = await fetch(`${CORS_PROXY}${encodedUrl}`);
    const data = await response.json();
    
    if (!data.contents) {
      throw new Error(`No content found for ${source.url}`);
    }

    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(data.contents, "text/xml");
    
    const items = Array.from(xmlDoc.querySelectorAll("item"));
    
    return items.map((item) => {
      const title = item.querySelector("title")?.textContent || "Untitled";
      const link = item.querySelector("link")?.textContent || "";
      const guid = item.querySelector("guid")?.textContent || link;
      const pubDate = item.querySelector("pubDate")?.textContent || "";
      const description = item.querySelector("description")?.textContent || "";
      
      // Basic cleanup of description for snippet
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = description;
      const contentSnippet = tempDiv.textContent || tempDiv.innerText || "";

      return {
        id: guid,
        sourceId: source.id,
        title,
        link,
        pubDate,
        contentSnippet: contentSnippet.slice(0, 300) + (contentSnippet.length > 300 ? '...' : ''),
        isoDate: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString()
      };
    });
  } catch (error) {
    console.error(`Error fetching RSS feed ${source.url}:`, error);
    return [];
  }
};

export const fetchAllFeeds = async (sources: FeedSource[]): Promise<RSSItem[]> => {
  const promises = sources.map(source => fetchRSSFeed(source));
  const results = await Promise.all(promises);
  // Flatten array
  return results.flat().sort((a, b) => {
    return new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime();
  });
};