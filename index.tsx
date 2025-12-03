import { GoogleGenAI, Type } from "@google/genai";

// DOM Elements
const seoForm = document.getElementById('seo-form') as HTMLFormElement;
const urlInput = document.getElementById('url-input') as HTMLInputElement;
const keywordInput = document.getElementById('keyword-input') as HTMLInputElement;
const keywordTagsContainer = document.getElementById('keyword-tags-container') as HTMLDivElement;
const keywordCountDisplay = document.getElementById('keyword-count-display') as HTMLSpanElement;
const competitorCheckbox = document.getElementById('competitor-checkbox') as HTMLInputElement;
const analyzeButton = document.getElementById('analyze-button') as HTMLButtonElement;
const findTrendsButton = document.getElementById('find-trends-button') as HTMLButtonElement;
const keywordIdeasButton = document.getElementById('keyword-ideas-button') as HTMLButtonElement;
const reportButton = document.getElementById('report-button') as HTMLButtonElement;
const backlinkButton = document.getElementById('backlink-button') as HTMLButtonElement;
const loadingIndicator = document.getElementById('loading-indicator') as HTMLDivElement;
const seoResultsContainer = document.getElementById('seo-results-container') as HTMLElement;
const trendsResultsContainer = document.getElementById('trends-results-container') as HTMLElement;
const reportResultsContainer = document.getElementById('report-results-container') as HTMLElement;
const competitorResultsContainer = document.getElementById('competitor-results-container') as HTMLElement;
const keywordSuggestionsContainer = document.getElementById('keyword-suggestions-container') as HTMLElement;
const backlinkResultsContainer = document.getElementById('backlink-results-container') as HTMLElement;

let keywords: string[] = [];
const MAX_KEYWORDS = 5;

// Initialize the Google AI client
let ai: GoogleGenAI;
try {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
} catch (error) {
    console.error("Failed to initialize GoogleGenAI:", error);
    displayError("Could not initialize the AI service. Please ensure your setup is correct.");
}

// --- JSON Schemas for AI Responses ---

const seoAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        overall_score: { type: Type.NUMBER, description: "Overall SEO score from 0-100." },
        score_explanation: { type: Type.STRING, description: "A brief explanation of why this score was given." },
        title_tag: { type: Type.STRING, description: "Analysis of the page title tag." },
        meta_description: { type: Type.STRING, description: "Analysis of the meta description." },
        h1_tag: { type: Type.STRING, description: "Analysis of the H1 heading." },
        content_analysis: {
            type: Type.OBJECT,
            description: "Detailed analysis of the page content.",
            properties: {
                summary: { type: Type.STRING, description: "General analysis of the content's relevance, keyword usage, and quality." },
                word_count: { type: Type.NUMBER, description: "The approximate word count of the main content." },
                readability: { type: Type.STRING, description: "An estimated readability assessment (e.g., 'Good', 'Fair', 'Needs Improvement') with a brief explanation." },
                semantic_keywords: {
                    type: Type.ARRAY,
                    description: "A list of semantically related keywords that should be on the page.",
                    items: { type: Type.STRING }
                }
            },
            required: ["summary", "word_count", "readability", "semantic_keywords"]
        },
        ai_content_detection: {
            type: Type.OBJECT,
            description: "Analysis of the content for AI generation.",
            properties: {
                originality_score: { type: Type.NUMBER, description: "A score from 0 to 100, where 100 is completely original human-written content." },
                explanation: { type: Type.STRING, description: "A brief explanation for the given originality score." }
            },
            required: ["originality_score", "explanation"]
        },
         linking_analysis: { type: Type.STRING, description: "Analysis of internal and external linking strategy." },
         image_seo: { type: Type.STRING, description: "Analysis of image alt text and optimization opportunities." },
        recommendations: {
            type: Type.ARRAY,
            description: "A list of actionable recommendations to improve on-page SEO, prioritized and categorized.",
            items: {
                type: Type.OBJECT,
                properties: {
                    category: { type: Type.STRING, description: "The category of the recommendation (e.g., 'Content', 'Technical SEO', 'User Experience')." },
                    text: { type: Type.STRING, description: "The specific recommendation text." }
                },
                required: ["category", "text"]
            }
        }
    },
    required: ["overall_score", "score_explanation", "title_tag", "meta_description", "h1_tag", "content_analysis", "ai_content_detection", "linking_analysis", "image_seo", "recommendations"]
};

const trendingKeywordsSchema = {
    type: Type.OBJECT,
    properties: {
        trending_keywords: {
            type: Type.ARRAY,
            description: "A list of trending keywords relevant to the website's niche.",
            items: {
                type: Type.OBJECT,
                properties: {
                    keyword: { type: Type.STRING, description: "The trending keyword." },
                    reason: { type: Type.STRING, description: "A brief explanation of why this keyword is trending or relevant for the target audience." }
                },
                required: ["keyword", "reason"]
            }
        }
    },
    required: ["trending_keywords"]
};

const keywordSuggestionsSchema = {
    type: Type.OBJECT,
    properties: {
        long_tail_keywords: {
            type: Type.ARRAY,
            description: "A list of 5-7 longer, more specific keyword phrases.",
            items: { type: Type.STRING }
        },
        related_questions: {
            type: Type.ARRAY,
            description: "A list of 5-7 common questions users search for related to the topic.",
            items: { type: Type.STRING }
        },
        semantic_keywords: {
            type: Type.ARRAY,
            description: "A list of 5-7 keywords that are conceptually related to the main topic.",
            items: { type: Type.STRING }
        }
    },
    required: ["long_tail_keywords", "related_questions", "semantic_keywords"]
};

const lighthouseReportSchema = {
    type: Type.OBJECT,
    properties: {
        performance: {
            type: Type.OBJECT,
            properties: {
                score: { type: Type.NUMBER, description: "Overall performance score (0-100)." },
                metrics: {
                    type: Type.OBJECT,
                    properties: {
                        largest_contentful_paint: {
                            type: Type.OBJECT,
                            properties: {
                                value: { type: Type.STRING, description: "Estimated LCP value (e.g., '~2.8s')." },
                                analysis: { type: Type.STRING, description: "Analysis of factors affecting LCP." }
                            },
                             required: ["value", "analysis"]
                        },
                        cumulative_layout_shift: {
                            type: Type.OBJECT,
                            properties: {
                                value: { type: Type.STRING, description: "Estimated CLS value (e.g., '~0.15')." },
                                analysis: { type: Type.STRING, description: "Analysis of factors affecting CLS." }
                            },
                             required: ["value", "analysis"]
                        },
                        interaction_to_next_paint: {
                            type: Type.OBJECT,
                            properties: {
                                value: { type: Type.STRING, description: "Estimated INP value (e.g., '~250ms')." },
                                analysis: { type: Type.STRING, description: "Analysis of factors affecting INP." }
                            },
                             required: ["value", "analysis"]
                        },
                        first_contentful_paint: {
                            type: Type.OBJECT,
                            properties: {
                                value: { type: Type.STRING, description: "Estimated FCP value (e.g., '~1.2s')." },
                                analysis: { type: Type.STRING, description: "Analysis of factors affecting FCP." }
                            },
                            required: ["value", "analysis"]
                        },
                    },
                    required: ["largest_contentful_paint", "cumulative_layout_shift", "interaction_to_next_paint", "first_contentful_paint"]
                },
                opportunities: {
                    type: Type.ARRAY,
                    description: "Actionable recommendations to improve performance.",
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            recommendation: { type: Type.STRING, description: "The specific recommendation." },
                            estimated_savings: { type: Type.STRING, description: "Estimated time savings (e.g., '~0.5s')." }
                        },
                        required: ["recommendation", "estimated_savings"]
                    }
                }
            },
            required: ["score", "metrics", "opportunities"]
        },
        accessibility: {
            type: Type.OBJECT,
            properties: {
                score: { type: Type.NUMBER, description: "Overall accessibility score (0-100)." },
                checks: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING, description: "Name of the accessibility check." },
                            passed: { type: Type.BOOLEAN, description: "Whether the check passed or failed." },
                            description: { type: Type.STRING, description: "Description of the check." }
                        },
                        required: ["name", "passed", "description"]
                    }
                }
            },
            required: ["score", "checks"]
        },
        best_practices: {
            type: Type.OBJECT,
            properties: {
                score: { type: Type.NUMBER, description: "Overall best practices score (0-100)." },
                checks: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING, description: "Name of the best practice check." },
                            passed: { type: Type.BOOLEAN, description: "Whether the check passed or failed." },
                            description: { type: Type.STRING, description: "Description of the check." }
                        },
                        required: ["name", "passed", "description"]
                    }
                }
            },
            required: ["score", "checks"]
        },
        seo: {
            type: Type.OBJECT,
            properties: {
                score: { type: Type.NUMBER, description: "Overall SEO score (0-100)." },
                checks: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            name: { type: Type.STRING, description: "Name of the SEO check." },
                            passed: { type: Type.BOOLEAN, description: "Whether the check passed or failed." },
                            description: { type: Type.STRING, description: "Description of the check." }
                        },
                        required: ["name", "passed", "description"]
                    }
                }
            },
            required: ["score", "checks"]
        }
    },
    required: ["performance", "accessibility", "best_practices", "seo"]
};


// --- Keyword Input Logic ---
function addKeywordsFromInput(inputValue: string) {
    const newKeywords = inputValue.split(',')
        .map(kw => kw.trim())
        .filter(kw => kw.length > 0 && !keywords.includes(kw) && keywords.length < MAX_KEYWORDS);

    if (newKeywords.length > 0) {
        keywords.push(...newKeywords.slice(0, MAX_KEYWORDS - keywords.length));
        renderKeywordTags();
    }
    keywordInput.value = '';
}

keywordInput.addEventListener('input', () => {
    if (keywordInput.value.includes(',')) {
        addKeywordsFromInput(keywordInput.value);
    }
});

keywordInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        addKeywordsFromInput(keywordInput.value);
    }
});

keywordInput.addEventListener('paste', (e) => {
    e.preventDefault();
    const pastedText = e.clipboardData?.getData('text') || '';
    addKeywordsFromInput(pastedText);
});


function renderKeywordTags() {
    keywordTagsContainer.innerHTML = '';
    keywords.forEach(kw => {
        const tagElement = document.createElement('span');
        tagElement.className = 'keyword-tag-item';
        tagElement.textContent = kw;
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-tag-btn';
        removeBtn.textContent = '×';
        removeBtn.setAttribute('aria-label', `Remove ${kw}`);
        removeBtn.onclick = () => {
            keywords = keywords.filter(k => k !== kw);
            renderKeywordTags();
        };
        tagElement.appendChild(removeBtn);
        keywordTagsContainer.appendChild(tagElement);
    });
    
    // Update count and disabled state
    keywordCountDisplay.textContent = `(${keywords.length}/${MAX_KEYWORDS})`;
    if (keywords.length >= MAX_KEYWORDS) {
        keywordInput.disabled = true;
        keywordInput.placeholder = 'Maximum keywords reached';
    } else {
        keywordInput.disabled = false;
        keywordInput.placeholder = 'Type a keyword and press Enter or use commas...';
    }
}

// Initial render for keyword count
renderKeywordTags();

// --- Form Submission Router ---
seoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!ai) {
        displayError("AI Service is not available.");
        return;
    }

    const url = urlInput.value;
    if (!url) {
        displayError("Please provide a URL to analyze.");
        return;
    }
     if (keywords.length === 0 && !competitorCheckbox.checked) {
        displayError("Please provide at least one keyword for SEO Analysis.");
        return;
    }
     if (keywords.length === 0 && competitorCheckbox.checked) {
        displayError("Please provide at least one keyword for Competitive Analysis.");
        return;
    }


    if (competitorCheckbox.checked) {
        handleCompetitorAnalysis(url, keywords[0]);
    } else {
        handleSeoAnalysis(url, keywords);
    }
});

async function handleSeoAnalysis(url: string, keywords: string[]) {
    setLoading(true, 'Analyzing SEO...');
    try {
        const analysisPromises = keywords.map(keyword => fetchSeoAnalysis(url, keyword));
        const results = await Promise.all(analysisPromises);
        const analysisData = results.map((res, index) => ({
            keyword: keywords[index],
            analysis: res
        }));
        displayTabbedResults(analysisData);
    } catch (error) {
        console.error("Error during SEO analysis:", error);
        displayError("An error occurred while analyzing the page. The AI may be experiencing high traffic or the URL might be inaccessible. Please try again later.", seoResultsContainer, error);
    } finally {
        setLoading(false);
    }
}

async function handleCompetitorAnalysis(url: string, keyword: string) {
    setLoading(true, 'Running Competitive Analysis...');
    try {
        const result = await fetchCompetitorAnalysis(url, keyword);
        if (!result) {
            throw new Error("The AI response was not in the expected format.");
        }
        displayCompetitorAnalysis(result);
    } catch (error) {
        console.error("Error during competitor analysis:", error);
        displayError("An error occurred during the competitive analysis. Please try again.", competitorResultsContainer, error);
    } finally {
        setLoading(false);
    }
}


// --- Trending Keywords ---
findTrendsButton.addEventListener('click', async () => {
    if (!ai) {
        displayError("AI Service is not available.", trendsResultsContainer);
        return;
    }
    const url = urlInput.value;
    if (!url) {
        displayError("Please provide a URL to find trending keywords.", trendsResultsContainer);
        return;
    }

    setLoading(true, 'Finding Trends...');
    try {
        const trends = await fetchTrendingKeywords(url);
        displayTrendingKeywords(trends);
    } catch (error) {
        console.error("Error fetching trending keywords:", error);
        displayError("Could not fetch trending keywords. Please check the URL or try again later.", trendsResultsContainer, error);
    } finally {
        setLoading(false);
    }
});

// --- Keyword Ideas ---
keywordIdeasButton.addEventListener('click', async () => {
    if (!ai) {
        displayError("AI Service is not available.", keywordSuggestionsContainer);
        return;
    }
    const url = urlInput.value;
    if (!url) {
        displayError("Please provide a URL to generate keyword ideas.", keywordSuggestionsContainer);
        return;
    }

    setLoading(true, 'Generating Keyword Ideas...');
    try {
        const ideas = await fetchKeywordSuggestions(url, keywords);
        displayKeywordSuggestions(ideas);
    } catch (error) {
        console.error("Error fetching keyword ideas:", error);
        displayError("Could not generate keyword ideas. Please try again later.", keywordSuggestionsContainer, error);
    } finally {
        setLoading(false);
    }
});


// --- Website Report ---
reportButton.addEventListener('click', async () => {
    if (!ai) {
        displayError("AI Service is not available.", reportResultsContainer);
        return;
    }
    const url = urlInput.value;
    if (!url) {
        displayError("Please provide a URL to generate a website report.", reportResultsContainer);
        return;
    }
    setLoading(true, 'Generating Lighthouse-Style Report...');
    try {
        const report = await fetchWebsiteAnalysisReport(url);
        displayWebsiteReport(report);
    } catch (error) {
        console.error("Error generating website report:", error);
        displayError("Could not generate the report. Please check the URL or try again later.", reportResultsContainer, error);
    } finally {
        setLoading(false);
    }
});

// --- Backlink Analysis ---
backlinkButton.addEventListener('click', async () => {
    if (!ai) {
        displayError("AI Service is not available.", backlinkResultsContainer);
        return;
    }
    const url = urlInput.value;
    if (!url) {
        displayError("Please provide a URL to analyze backlinks.", backlinkResultsContainer);
        return;
    }
    setLoading(true, 'Analyzing Backlink Profile...');
    try {
        const report = await fetchBacklinkAnalysis(url);
        if (!report) {
            throw new Error("The AI response was not in the expected format.");
        }
        displayBacklinkAnalysis(report);
    } catch (error) {
        console.error("Error analyzing backlinks:", error);
        displayError("Could not analyze the backlink profile. The AI may be experiencing high traffic. Please try again later.", backlinkResultsContainer, error);
    } finally {
        setLoading(false);
    }
});


async function fetchSeoAnalysis(url: string, keyword: string) {
    const prompt = `Act as a world-class on-page SEO expert. Your analysis must be incredibly detailed.
        Analyze the webpage at the URL "${url}" for the primary target keyword "${keyword}".
        Even if you cannot access the URL, perform the analysis based on established SEO best practices for a page with that URL and keyword.
        For recommendations, categorize each one into logical groups like 'Content', 'Technical SEO', or 'User Experience'.
        Additionally, analyze the content for originality. Provide an 'ai_content_detection' object with an 'originality_score' from 0-100 (where 100 is completely original human-written content) and a brief 'explanation'.
        Provide a comprehensive analysis and return it as a JSON object with the specified schema. Your analysis must be specific to the keyword provided.`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: seoAnalysisSchema },
    });
    return JSON.parse(response.text.trim());
}

async function fetchTrendingKeywords(url: string) {
    const prompt = `As a market research and SEO expert, analyze the content of the webpage at "${url}".
        First, identify the primary product, service, or topic discussed and determine its specific niche.
        Then, based on that niche, identify a list of 5-10 current trending keywords or search phrases.
        Return the results as a JSON object matching the specified schema.`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: trendingKeywordsSchema },
    });
    return JSON.parse(response.text.trim());
}

async function fetchKeywordSuggestions(url: string, keywords: string[]) {
    const prompt = `As a keyword research specialist, analyze the content of the webpage at "${url}" and consider the initial keywords: "${keywords.join(', ')}".
        Based on this context, generate a list of related keyword ideas to expand content strategy. Provide:
        - 5-7 long-tail keywords (more specific phrases).
        - 5-7 common user questions related to the topic.
        - 5-7 semantically related keywords (conceptually similar terms).
        Return the results as a single JSON object matching the specified schema.`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: keywordSuggestionsSchema },
    });
    return JSON.parse(response.text.trim());
}

async function fetchWebsiteAnalysisReport(url: string) {
    const prompt = `Act as an expert performance and technical SEO auditor, emulating the Google Lighthouse tool. Your task is to conduct a detailed, Lighthouse-style analysis of the webpage at "${url}". Even if you cannot access the URL live, infer its structure and likely performance based on common web development patterns for a page with this URL. Your analysis must be incredibly detailed and structured, covering four key areas: Performance, Accessibility, Best Practices, and SEO.

For the Performance section:
- Provide an overall score from 0-100.
- For each Core Web Vital (LCP, CLS, INP) and FCP, provide an *estimated* value (e.g., "~2.8s", "~0.15") and a detailed analysis of what factors on the page likely influence this score.
- Identify specific, actionable "Opportunities" to improve performance, like 'Eliminate render-blocking resources' or 'Properly size images', and provide an estimated time saving for each.

For Accessibility, Best Practices, and SEO sections:
- Provide an overall score (0-100) for each category.
- For each category, provide a list of specific checks. For each check, indicate whether the page has likely 'passed' or 'failed' and give a brief description. Examples: "Image elements have [alt] attributes" (Accessibility), "Uses HTTPS" (Best Practices), "Document has a <title> element" (SEO).

Return the entire, comprehensive audit as a single JSON object that strictly adheres to the provided JSON schema. Do not include any text outside of the JSON object.`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { responseMimeType: "application/json", responseSchema: lighthouseReportSchema },
    });
    return JSON.parse(response.text.trim());
}

async function fetchCompetitorAnalysis(url: string, keyword: string) {
    const prompt = `Act as a world-class digital marketing strategist specializing in competitive SEO analysis.
For the keyword "${keyword}", perform a Google Search to identify the top 3 organic search results that are direct competitors to the page at "${url}". Do not include the user's URL ("${url}") in the competitor list.

Then, conduct a head-to-head analysis:
1. Analyze the user's page: "${url}".
2. Analyze each of the top 3 competitor pages you found.

For each of the 4 pages, provide a concise summary, an estimated SEO score (0-100), a list of 2-3 key strengths, and a list of 2-3 key weaknesses.

Finally, provide a high-level strategic recommendation for the user on how to improve their content and SEO to outrank these specific competitors.

Return the entire analysis as a valid JSON object within a single code block. The JSON object must conform to this structure:
{
  "user_page_analysis": { "url": string, "score": number, "summary": string, "strengths": string[], "weaknesses": string[] },
  "competitor_analysis": [
    { "url": string, "score": number, "summary": string, "strengths": string[], "weaknesses": string[] }
  ],
  "strategic_recommendations": string
}
Do not include any other text, explanations, or formatting outside of the JSON code block.`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { tools: [{googleSearch: {}}] },
    });
    return extractJsonFromString(response.text);
}

async function fetchBacklinkAnalysis(url: string) {
    const prompt = `Act as an expert backlink analysis tool. Use Google Search to find information about the backlink profile for the URL "${url}".
Based on your search, provide an estimation of the number of referring domains and the total number of backlinks. Also, provide a brief qualitative analysis of the backlink profile's quality, considering factors like the authority of linking domains.
Return the entire analysis as a single, valid JSON object within a markdown code block. The JSON object must conform to this structure:
{
  "referring_domains": number,
  "total_backlinks": number,
  "profile_analysis": string
}
Do not include any other text, explanations, or formatting outside of the JSON code block.`;

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: { tools: [{googleSearch: {}}] },
    });
    return extractJsonFromString(response.text);
}


function setLoading(isLoading: boolean, text: string = 'Analyzing...') {
    const loadingText = loadingIndicator.querySelector('p');
    const buttons = [analyzeButton, findTrendsButton, reportButton, keywordIdeasButton, backlinkButton];
    if (isLoading) {
        buttons.forEach(btn => btn.disabled = true);
        if (loadingText) loadingText.textContent = text;
        loadingIndicator.classList.remove('hidden');
        
        // Clear all result containers
        [seoResultsContainer, trendsResultsContainer, reportResultsContainer, competitorResultsContainer, keywordSuggestionsContainer, backlinkResultsContainer].forEach(container => {
            container.innerHTML = '';
            container.classList.add('hidden');
        });
        seoResultsContainer.classList.remove('visible');

    } else {
        buttons.forEach(btn => btn.disabled = false);
        loadingIndicator.classList.add('hidden');
    }
}

function displayTabbedResults(results: { keyword: string; analysis: any }[]) {
    seoResultsContainer.innerHTML = '';
    seoResultsContainer.classList.remove('hidden');
    seoResultsContainer.classList.add('visible');

    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'results-tabs';

    const contentContainer = document.createElement('div');
    contentContainer.className = 'results-content';

    results.forEach((result, index) => {
        const tabButton = document.createElement('button');
        tabButton.className = 'tab-btn';
        tabButton.textContent = result.keyword;
        tabButton.setAttribute('role', 'tab');
        tabButton.setAttribute('aria-controls', `content-${index}`);
        tabButton.dataset.index = index.toString();
        if (index === 0) {
            tabButton.classList.add('active');
            tabButton.setAttribute('aria-selected', 'true');
        }
        tabButton.addEventListener('click', () => {
            tabsContainer.querySelector('.tab-btn.active')?.classList.remove('active');
            tabsContainer.querySelector('.tab-btn.active')?.setAttribute('aria-selected', 'false');
            tabButton.classList.add('active');
            tabButton.setAttribute('aria-selected', 'true');
            renderSingleReport(result.analysis, contentContainer);
        });
        tabsContainer.appendChild(tabButton);
    });

    seoResultsContainer.appendChild(tabsContainer);
    seoResultsContainer.appendChild(contentContainer);

    if (results.length > 0) {
        renderSingleReport(results[0].analysis, contentContainer);
    }
}

function renderSingleReport(data: any, container: HTMLElement) {
    container.innerHTML = ''; // Clear previous report

    const topRow = document.createElement('div');
    topRow.className = 'results-grid';
    
    const scoreCard = createScoreCard(data.overall_score, data.score_explanation);
    topRow.appendChild(scoreCard);

    const recommendationsCard = document.createElement('div');
    recommendationsCard.className = 'result-card';
    recommendationsCard.innerHTML = `<h2><i class="icon">💡</i>Actionable Recommendations</h2>`;
    const groupedRecommendations = (data.recommendations || []).reduce((acc: any, rec: { category: string; text: string }) => {
        (acc[rec.category] = acc[rec.category] || []).push(rec.text);
        return acc;
    }, {});

    const accordionContainer = document.createElement('div');
    accordionContainer.className = 'recommendations-accordion';
    for (const category in groupedRecommendations) {
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = category;
        const content = document.createElement('div');
        content.className = 'accordion-content';
        content.innerHTML = createListHtml(groupedRecommendations[category]);
        details.appendChild(summary);
        details.appendChild(content);
        accordionContainer.appendChild(details);
    }
    recommendationsCard.appendChild(accordionContainer);
    topRow.appendChild(recommendationsCard);
    container.appendChild(topRow);

    const analysisWrapper = document.createElement('div');
    analysisWrapper.className = 'result-card';
    analysisWrapper.innerHTML = '<h2><i class="icon">🔬</i>Detailed Analysis</h2>';
    const analysisGrid = document.createElement('div');
    analysisGrid.className = 'analysis-grid';
    createAnalysisSubCard(analysisGrid, 'Title Tag', data.title_tag);
    createAnalysisSubCard(analysisGrid, 'Meta Description', data.meta_description);
    createAnalysisSubCard(analysisGrid, 'H1 Heading', data.h1_tag);
    if (data.ai_content_detection) {
        createAiContentCard(analysisGrid, data.ai_content_detection);
    }
    if (data.content_analysis) {
        const content = data.content_analysis;
        let contentHtml = `<p>${sanitize(content.summary)}</p>
            <div class="content-metrics">
                <div><strong>Word Count:</strong> ${content.word_count || 'N/A'}</div>
                <div><strong>Readability:</strong> ${content.readability || 'N/A'}</div>
            </div>`;
        if (content.semantic_keywords && content.semantic_keywords.length > 0) {
            contentHtml += `<h3>Suggested Semantic Keywords</h3><div class="keyword-tags">`;
            content.semantic_keywords.forEach((kw: string) => { contentHtml += `<span class="keyword-tag">${kw}</span>`; });
            contentHtml += `</div>`;
        }
        createAnalysisSubCard(analysisGrid, 'Content Analysis', contentHtml, true);
    }
    createAnalysisSubCard(analysisGrid, 'Linking Analysis', data.linking_analysis);
    createAnalysisSubCard(analysisGrid, 'Image SEO', data.image_seo);
    analysisWrapper.appendChild(analysisGrid);
    container.appendChild(analysisWrapper);
}

function displayCompetitorAnalysis(data: any) {
    competitorResultsContainer.innerHTML = '';
    competitorResultsContainer.classList.remove('hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'competitor-report-card';
    wrapper.innerHTML = `
        <h2><span class="icon">⚔️</span> Competitive Analysis</h2>
        <div class="report-summary">
            <h3>Strategic Recommendations</h3>
            <p>${sanitize(data.strategic_recommendations) || 'No overall strategy provided.'}</p>
        </div>`;

    const grid = document.createElement('div');
    grid.className = 'comparison-grid';

    // User's Page
    if (data.user_page_analysis) {
        grid.appendChild(createComparisonCard(data.user_page_analysis, true));
    }

    // Competitor Pages
    if (data.competitor_analysis && data.competitor_analysis.length > 0) {
        data.competitor_analysis.forEach((competitor: any, index: number) => {
            grid.appendChild(createComparisonCard(competitor, false, index + 1));
        });
    }

    wrapper.appendChild(grid);
    competitorResultsContainer.appendChild(wrapper);
}

function createComparisonCard(analysis: any, isUserPage: boolean, competitorIndex?: number) {
    const card = document.createElement('div');
    card.className = isUserPage ? 'comparison-card your-page' : 'comparison-card competitor-page';

    const title = isUserPage ? 'Your Page' : `Competitor #${competitorIndex}`;
    const score = Math.round(analysis.score);
    const scoreColor = score > 80 ? 'var(--success-color)' : score > 50 ? 'var(--warning-color)' : 'var(--danger-color)';
    
    card.innerHTML = `
        <div class="comparison-card-header">
            <h3>${title}</h3>
            <div class="score-badge" style="background-color: ${scoreColor};">${score}</div>
        </div>
        <a href="${analysis.url}" target="_blank" rel="noopener noreferrer" class="competitor-url">${analysis.url}</a>
        <p class="summary">${sanitize(analysis.summary)}</p>
        <h4>Strengths</h4>
        ${createListHtml(analysis.strengths, 'strengths')}
        <h4>Weaknesses</h4>
        ${createListHtml(analysis.weaknesses, 'weaknesses')}
    `;
    return card;
}


function createAnalysisSubCard(container: HTMLElement, title: string, content: string, isHtml = false) {
    if (content) {
        const card = document.createElement('div');
        card.className = 'analysis-sub-card';
        card.innerHTML = `<h3>${title}</h3>` + (isHtml ? content : `<p>${sanitize(content)}</p>`);
        container.appendChild(card);
    }
}

function createAiContentCard(container: HTMLElement, data: { originality_score: number, explanation: string }) {
    const card = document.createElement('div');
    card.className = 'analysis-sub-card';
    const score = Math.round(data.originality_score);
    const scoreColor = score > 80 ? 'var(--success-color)' : score > 50 ? 'var(--warning-color)' : 'var(--danger-color)';
    
    card.innerHTML = `
        <h3>Content Originality</h3>
        <div class="originality-score-display">
            <span class="originality-score-value" style="color: ${scoreColor};">${score}/100</span>
        </div>
        <p>${sanitize(data.explanation)}</p>
    `;
    container.appendChild(card);
}

function displayTrendingKeywords(data: any) {
    trendsResultsContainer.innerHTML = '';
    trendsResultsContainer.classList.remove('hidden');
    const wrapper = document.createElement('div');
    wrapper.className = 'result-card';
    wrapper.innerHTML = `<h2><i class="icon">📈</i>Trending Keyword Opportunities</h2>`;
    if (data.trending_keywords && data.trending_keywords.length > 0) {
        const trendsGrid = document.createElement('div');
        trendsGrid.className = 'trends-grid';
        data.trending_keywords.forEach((item: { keyword: string; reason: string }) => {
            const card = document.createElement('div');
            card.className = 'trend-card';
            card.innerHTML = `<h3>${sanitize(item.keyword)}</h3><p>${sanitize(item.reason)}</p>`;
            trendsGrid.appendChild(card);
        });
        wrapper.appendChild(trendsGrid);
    } else {
        wrapper.innerHTML += '<p>No specific trending keywords could be identified.</p>';
    }
    trendsResultsContainer.appendChild(wrapper);
}

function displayKeywordSuggestions(data: any) {
    keywordSuggestionsContainer.innerHTML = '';
    keywordSuggestionsContainer.classList.remove('hidden');
    const wrapper = document.createElement('div');
    wrapper.className = 'result-card';
    wrapper.innerHTML = `<h2><i class="icon">🔍</i>Keyword Ideas</h2>`;
    const suggestionsGrid = document.createElement('div');
    suggestionsGrid.className = 'suggestions-grid';

    const createCategoryCard = (title: string, keywords: string[]) => {
        if (!keywords || keywords.length === 0) return '';
        return `
            <div class="suggestion-category-card">
                <h3>${title}</h3>
                <ul>
                    ${keywords.map(kw => `<li>${sanitize(kw)}</li>`).join('')}
                </ul>
            </div>
        `;
    };
    
    suggestionsGrid.innerHTML += createCategoryCard('Long-Tail Keywords', data.long_tail_keywords);
    suggestionsGrid.innerHTML += createCategoryCard('Related Questions', data.related_questions);
    suggestionsGrid.innerHTML += createCategoryCard('Semantic Keywords', data.semantic_keywords);

    wrapper.appendChild(suggestionsGrid);
    keywordSuggestionsContainer.appendChild(wrapper);
}

function displayBacklinkAnalysis(data: any) {
    backlinkResultsContainer.innerHTML = '';
    backlinkResultsContainer.classList.remove('hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'result-card';
    wrapper.innerHTML = `<h2><i class="icon">🔗</i>Backlink Profile Analysis</h2>`;

    const grid = document.createElement('div');
    grid.className = 'backlinks-grid';

    const createMetricCard = (label: string, value: number) => {
        const card = document.createElement('div');
        card.className = 'backlink-metric-card';
        card.innerHTML = `
            <div class="metric-value">${value.toLocaleString() || 'N/A'}</div>
            <p class="metric-label">${label}</p>
        `;
        return card;
    };

    grid.appendChild(createMetricCard('Referring Domains', data.referring_domains));
    grid.appendChild(createMetricCard('Total Backlinks', data.total_backlinks));
    wrapper.appendChild(grid);
    
    const analysisCard = document.createElement('div');
    analysisCard.className = 'backlink-analysis-card';
    analysisCard.innerHTML = `
        <h3>Profile Quality Analysis</h3>
        <p>${sanitize(data.profile_analysis) || 'No detailed analysis was provided.'}</p>
    `;
    wrapper.appendChild(analysisCard);

    backlinkResultsContainer.appendChild(wrapper);
}


function displayWebsiteReport(data: any) {
    reportResultsContainer.innerHTML = '';
    reportResultsContainer.classList.remove('hidden');

    const reportWrapper = document.createElement('div');
    reportWrapper.className = 'lighthouse-report';
    reportWrapper.innerHTML = `<h2><span class="icon">💡</span>AI-Powered Lighthouse Report</h2>`;

    // Scores Header
    const scoresHeader = document.createElement('div');
    scoresHeader.className = 'lighthouse-scores-header';
    scoresHeader.appendChild(createScoreGauge('Performance', data.performance?.score || 0));
    scoresHeader.appendChild(createScoreGauge('Accessibility', data.accessibility?.score || 0));
    scoresHeader.appendChild(createScoreGauge('Best Practices', data.best_practices?.score || 0));
    scoresHeader.appendChild(createScoreGauge('SEO', data.seo?.score || 0));
    reportWrapper.appendChild(scoresHeader);

    // Performance Section
    const perfSection = document.createElement('section');
    perfSection.className = 'lighthouse-section';
    perfSection.innerHTML = `<h3><span class="icon">🚀</span>Performance</h3>`;

    const metricsGrid = document.createElement('div');
    metricsGrid.className = 'lighthouse-metrics-grid';
    if(data.performance?.metrics) {
        const m = data.performance.metrics;
        metricsGrid.appendChild(createMetricCard('Largest Contentful Paint', m.largest_contentful_paint?.value, m.largest_contentful_paint?.analysis, 'lcp'));
        metricsGrid.appendChild(createMetricCard('Interaction to Next Paint', m.interaction_to_next_paint?.value, m.interaction_to_next_paint?.analysis, 'inp'));
        metricsGrid.appendChild(createMetricCard('Cumulative Layout Shift', m.cumulative_layout_shift?.value, m.cumulative_layout_shift?.analysis, 'cls'));
        metricsGrid.appendChild(createMetricCard('First Contentful Paint', m.first_contentful_paint?.value, m.first_contentful_paint?.analysis, 'fcp'));
    }
    perfSection.appendChild(metricsGrid);

    if (data.performance?.opportunities?.length > 0) {
        perfSection.innerHTML += `<h4>Opportunities</h4>`;
        const opportunitiesTable = createOpportunitiesTable(data.performance.opportunities);
        perfSection.appendChild(opportunitiesTable);
    }
    reportWrapper.appendChild(perfSection);

    // Accordion Sections (Accessibility, Best Practices, SEO)
    if(data.accessibility) reportWrapper.appendChild(createAccordionSection('♿', 'Accessibility', data.accessibility));
    if(data.best_practices) reportWrapper.appendChild(createAccordionSection('✅', 'Best Practices', data.best_practices));
    if(data.seo) reportWrapper.appendChild(createAccordionSection('🔍', 'SEO', data.seo));

    reportResultsContainer.appendChild(reportWrapper);
}

function createScoreGauge(name: string, score: number) {
    const gauge = document.createElement('div');
    gauge.className = 'score-gauge';
    const scoreColor = score >= 90 ? 'var(--success-color)' : score >= 50 ? 'var(--warning-color)' : 'var(--danger-color)';
    
    gauge.innerHTML = `
        <div class="gauge-circle" style="--score-color: ${scoreColor}; --score-value: ${score}">
            <span class="gauge-value">${score}</span>
        </div>
        <p class="gauge-name">${name}</p>
    `;
    return gauge;
}

function getMetricPerformance(metricName: string, valueStr: string | undefined): { rating: 'good' | 'needs-improvement' | 'poor', color: string } {
    if (!valueStr) return { rating: 'poor', color: 'var(--danger-color)' };
    
    const value = parseFloat(valueStr.replace(/[^0-9.]/g, ''));
    if (isNaN(value)) return { rating: 'poor', color: 'var(--danger-color)' };

    let isGood = false, isPoor = false;

    switch (metricName) {
        case 'lcp': // seconds
        case 'fcp': // seconds
            isGood = value <= (metricName === 'lcp' ? 2.5 : 1.8);
            isPoor = value > (metricName === 'lcp' ? 4.0 : 3.0);
            break;
        case 'inp': // milliseconds
            isGood = value <= 200;
            isPoor = value > 500;
            break;
        case 'cls': // unitless
            isGood = value <= 0.1;
            isPoor = value > 0.25;
            break;
    }

    if (isGood) return { rating: 'good', color: 'var(--success-color)' };
    if (isPoor) return { rating: 'poor', color: 'var(--danger-color)' };
    return { rating: 'needs-improvement', color: 'var(--warning-color)' };
}

function createMetricCard(name: string, value: string, analysis: string, metricName: string) {
    const card = document.createElement('div');
    card.className = 'metric-card';
    const performance = getMetricPerformance(metricName, value);
    
    card.innerHTML = `
        <h4>${name}</h4>
        <div class="metric-bar-container">
            <div class="metric-bar" style="background-color: ${performance.color};"></div>
        </div>
        <div class="metric-value">${sanitize(value) || 'N/A'}</div>
        <p>${sanitize(analysis) || 'No analysis provided.'}</p>
    `;
    return card;
}

function createOpportunitiesTable(opportunities: any[]) {
    const table = document.createElement('table');
    table.className = 'opportunities-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th>Recommendation</th>
                <th>Estimated Savings</th>
            </tr>
        </thead>
    `;
    const tbody = document.createElement('tbody');
    opportunities.forEach(op => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${sanitize(op.recommendation)}</td>
            <td>${sanitize(op.estimated_savings)}</td>
        `;
        tbody.appendChild(row);
    });
    table.appendChild(tbody);
    return table;
}

function createAccordionSection(icon: string, title: string, data: any) {
    const details = document.createElement('details');
    details.className = 'lighthouse-accordion';
    
    const summary = document.createElement('summary');
    summary.innerHTML = `<h3><span class="icon">${icon}</span>${title}</h3> <span class="score-badge" style="background-color: ${data.score >= 90 ? 'var(--success-color)' : data.score >= 50 ? 'var(--warning-color)' : 'var(--danger-color)'};">${data.score}</span>`;
    
    const content = document.createElement('div');
    content.className = 'accordion-content';

    if (data.checks && data.checks.length > 0) {
        data.checks.forEach((check: { passed: boolean; name: string; description: string; }) => {
            const checkEl = document.createElement('div');
            checkEl.className = 'check-item';
            const icon = check.passed ? '✅' : '❌';
            checkEl.innerHTML = `<span class="check-icon">${icon}</span> <p><strong>${sanitize(check.name)}</strong>: ${sanitize(check.description)}</p>`;
            content.appendChild(checkEl);
        });
    } else {
        content.innerHTML = `<p>No checks available for this category.</p>`;
    }

    details.appendChild(summary);
    details.appendChild(content);
    return details;
}

function createScoreCard(score: number, explanation: string) {
    const card = document.createElement('div');
    card.className = 'result-card score-card';
    const roundedScore = Math.round(score);
    const scoreColor = roundedScore > 80 ? 'var(--success-color)' : roundedScore > 50 ? 'var(--warning-color)' : 'var(--danger-color)';
    card.innerHTML = `
        <h2>Overall Score</h2>
        <div class="score-display">
            <span class="score-value">${roundedScore}/100</span>
            <div class="score-bar-container">
                <div class="score-bar" style="width: ${roundedScore}%; background-color: ${scoreColor};"></div>
            </div>
        </div>
        <p>${sanitize(explanation) || 'A comprehensive score based on key on-page SEO factors.'}</p>`;
    return card;
}

function createListHtml(items: string[], className?: string) {
    if (!items || items.length === 0) return `<p>No items to display.</p>`;
    let listHtml = `<ul class="${className || ''}">`;
    items.forEach(item => { listHtml += `<li>${sanitize(item)}</li>`; });
    listHtml += '</ul>';
    return listHtml;
}

function displayError(message: string, container: HTMLElement = seoResultsContainer, error?: any) {
    let detailedMessage = `<p><strong>An error occurred.</strong></p><p>${message}</p>`;
    if (error) {
        console.error(error); // Keep detailed log for developer
        if (error.message && error.message.includes('API key')) {
             detailedMessage = `<p><strong>Configuration Error</strong></p><p>Could not connect to the AI service. Please ensure the API key is configured correctly on the server.</p>`;
        } else if (error.message && (error.message.includes('fetch') || error.message.includes('NetworkError'))) {
             detailedMessage = `<p><strong>Network Error</strong></p><p>Could not reach the AI service. Please check your internet connection and try again.</p>`;
        } else {
             detailedMessage = `<p><strong>Unexpected Error</strong></p><p>Something went wrong. The AI service might be temporarily unavailable. Please try again in a few moments.</p>`;
        }
    }
    
    container.innerHTML = `<div class="error-message">${detailedMessage}</div>`;
    if (container.classList.contains('hidden')) {
        container.classList.remove('hidden');
    }
    if (container === seoResultsContainer) {
       container.classList.add('visible');
    }
}

function sanitize(text: string): string {
    if (!text) return '';
    return text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function extractJsonFromString(text: string): any | null {
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    const jsonString = match ? match[1] : text;
    try {
        return JSON.parse(jsonString.trim());
    } catch (e) {
        console.error("Failed to parse JSON from AI response:", e);
        console.error("Response text was:", jsonString);
        return null;
    }
}