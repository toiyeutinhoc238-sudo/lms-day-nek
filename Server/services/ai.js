/**
 * The language model behind the chatbot. Any service that speaks the OpenAI chat format works.
 * By default it is Cloudflare Workers AI, whose free daily allowance stops with an error when it
 * runs out instead of charging.
 */
const TIMEOUT_MS = 25_000;
const CLOUDFLARE_MODEL = '@cf/google/gemma-4-26b-a4b-it';

export class AiUnavailableError extends Error {}

/** Null until the service is configured, so the site works without it. Read on every call. */
export function aiSettings() {
    const {
        AI_API_KEY: apiKey,
        AI_BASE_URL: customUrl,
        AI_MODEL: customModel,
        CLOUDFLARE_ACCOUNT_ID: account,
    } = process.env;
    const cloudflare = !customUrl && Boolean(account);
    const baseUrl = customUrl || (account && `https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1`);
    const model = customModel || (cloudflare && CLOUDFLARE_MODEL);

    if (!apiKey || !baseUrl || !model) return null;
    return { apiKey, baseUrl: baseUrl.replace(/\/+$/, ''), model, cloudflare };
}

export async function complete(messages, { maxTokens, json = false }) {
    const settings = aiSettings();
    if (!settings) throw new AiUnavailableError('Chatbot chưa được cấu hình trên máy chủ');

    let response;
    let data;
    try {
        response = await fetch(`${settings.baseUrl}/chat/completions`, {
            method: 'POST',
            headers: { authorization: `Bearer ${settings.apiKey}`, 'content-type': 'application/json' },
            body: JSON.stringify({
                model: settings.model,
                messages,
                max_completion_tokens: maxTokens,
                temperature: json ? 0 : 0.4,
                ...(json && { response_format: { type: 'json_object' } }),
                // Long reasoning would use up the free allowance several times faster.
                ...(settings.cloudflare && { chat_template_kwargs: { enable_thinking: false } }),
            }),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        data = await response.json().catch(() => null);
    } catch (error) {
        throw new AiUnavailableError(`Không kết nối được dịch vụ AI (${error.name})`);
    }

    if (!response.ok) {
        const detail = data?.errors?.[0]?.message ?? data?.error?.message ?? '';
        throw new AiUnavailableError(`Dịch vụ AI báo lỗi ${response.status} ${detail}`.trim());
    }

    const text = String(data?.choices?.[0]?.message?.content ?? '')
        .replace(/<think>[\s\S]*?<\/think>/g, '')
        .trim();
    if (!text) throw new AiUnavailableError('Dịch vụ AI trả về câu trả lời rỗng');

    return {
        text,
        model: settings.model,
        usage: {
            promptTokens: Number(data.usage?.prompt_tokens) || 0,
            completionTokens: Number(data.usage?.completion_tokens) || 0,
        },
    };
}
