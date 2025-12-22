
import { RSSItem, FeedSource } from '../types';

export const fetchRSSFeed = async (source: FeedSource): Promise<RSSItem[]> => {
  const proxyStrategies = [
    // Strategy 1: rss2json API (Very reliable for CORS)
    async (url: string) => {
      const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error(`rss2json failed: ${res.statusText}`);
      const data = await res.json();
      if (data.status !== 'ok') throw new Error(data.message || 'rss2json returned error status');
      
      return data.items.map((item: any) => ({
        id: item.guid || item.link,
        sourceId: source.id,
        title: item.title,
        link: item.link,
        pubDate: item.pubDate,
        contentSnippet: item.description?.replace(/<[^>]*>?/gm, '').slice(0, 300) || "",
        isoDate: new Date(item.pubDate).toISOString()
      }));
    },
    // Strategy 2: CorsProxy.io (Direct XML parsing)
    async (url: string) => {
      const res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error(`CorsProxy failed: ${res.statusText}`);
      const xmlContent = await res.text();
      return parseXML(xmlContent, source.id);
    },
    // Strategy 3: CodeTabs (Fallback)
    async (url: string) => {
      const res = await fetch(`https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error(`CodeTabs failed: ${res.statusText}`);
      const xmlContent = await res.text();
      return parseXML(xmlContent, source.id);
    }
  ];

  for (const strategy of proxyStrategies) {
    try {
      return await strategy(source.url);
    } catch (error) {
      console.warn(`Strategy failed for ${source.url}:`, error);
    }
  }

  return [];
};

function parseXML(xmlContent: string, sourceId: string): RSSItem[] {
  if (!xmlContent || (!xmlContent.includes('<rss') && !xmlContent.includes('<feed'))) {
    throw new Error('Invalid XML');
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, "text/xml");
  const items = Array.from(xmlDoc.querySelectorAll("item, entry"));
  
  return items.map((item) => {
    const title = item.querySelector("title")?.textContent || "Untitled";
    const linkNode = item.querySelector("link");
    const link = linkNode?.textContent || linkNode?.getAttribute('href') || "";
    const guid = item.querySelector("guid, id")?.textContent || link;
    const pubDate = item.querySelector("pubDate, published, updated")?.textContent || "";
    const descriptionNode = item.querySelector("description, summary, content");
    const description = descriptionNode?.textContent || "";
    
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = description;
    const contentSnippet = (tempDiv.textContent || tempDiv.innerText || "").trim().slice(0, 300);

    return {
      id: guid,
      sourceId,
      title,
      link,
      pubDate,
      contentSnippet: contentSnippet + (contentSnippet.length >= 300 ? '...' : ''),
      isoDate: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString()
    };
  });
}

export const fetchAllFeedsWithProgress = async (
  sources: FeedSource[], 
  onProgress: (feedTitle: string) => void
): Promise<RSSItem[]> => {
  const results: RSSItem[][] = [];
  
  for (const source of sources) {
    onProgress(source.title);
    const feedItems = await fetchRSSFeed(source);
    results.push(feedItems);
  }
  
  return results.flat().sort((a, b) => {
    return new Date(b.isoDate || 0).getTime() - new Date(a.isoDate || 0).getTime();
  });
};
