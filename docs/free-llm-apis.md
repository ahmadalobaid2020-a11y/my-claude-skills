# واجهات LLM المجانية (Free LLM APIs)

ملخّص عربي لقائمة [mnfst/awesome-free-llm-apis](https://github.com/mnfst/awesome-free-llm-apis) (رخصة CC0)، مأخوذ من نسختها بتاريخ **2026-11-29**.

القائمة تضم المزوّدين الذين عندهم **باقة مجانية دائمة** لتوليد النصوص، لا أرصدة تجريبية ولا عروضاً مؤقتة. الحدود والنماذج تتغيّر كثيراً، فارجع للمصدر قبل أن تبني عليها شيئاً.

## أيّها أختار؟

| الحاجة | المزوّد | لماذا |
| --- | --- | --- |
| أفضل بداية عامة | Google Gemini | سياق 1M، يقبل نصاً وصوراً وصوتاً وفيديو، بدون بطاقة |
| أسرع استجابة | Groq | 30 طلباً/دقيقة و1,000 طلب/يوم، بدون بطاقة |
| مفتاح واحد لنماذج كثيرة | OpenRouter | نماذج `:free`، لكن 50 طلباً/يوم فقط |
| نص عربي | Cohere | فيه `Command R7B Arabic`؛ 1,000 طلب/شهر ولغير الاستخدام التجاري |
| تجربة بدون تسجيل ولا مفتاح | OVHcloud أو Kilo Code | OVH: طلبان/دقيقة لكل نموذج؛ Kilo: 200 طلب/ساعة |
| أكبر تشكيلة نماذج | NVIDIA NIM أو Cloudflare Workers AI | NVIDIA: للتجارب لا للإنتاج؛ Cloudflare: 10,000 Neuron/يوم |

## القائمة كاملة

اسم المزوّد رابط لصفحة إصدار المفتاح. RPM = طلب/دقيقة، RPD = طلب/يوم، TPM = توكن/دقيقة، TPD = توكن/يوم.

### شركات تدرّب نماذجها بنفسها

| المزوّد | الحد المجاني | الشروط | Base URL |
| --- | --- | --- | --- |
| [Google Gemini](https://aistudio.google.com/app/apikey) | غير منشور لكل نموذج؛ يظهر في AI Studio | بدون بطاقة. المحادثات المجانية قد تُستخدم لتحسين منتجات Google | `https://generativelanguage.googleapis.com/v1beta/openai/` |
| [Cohere](https://dashboard.cohere.com/api-keys) | 1,000 طلب/شهر، 20 RPM | بدون بطاقة. غير تجاري فقط | `https://api.cohere.ai/compatibility/v1` |
| [Z AI (Zhipu)](https://open.bigmodel.cn/usercenter/apikeys) | طلب واحد متزامن | بدون بطاقة، يقبل أرقام جوال من خارج الصين. المنصة الدولية: `https://api.z.ai/api/paas/v4` | `https://open.bigmodel.cn/api/paas/v4` |
| [Aion Labs](https://www.aionlabs.ai/app/api-keys/) | 15 RPM، 20K TPD | يطلب توثيق بطاقة (لا يُخصم منها). متخصص في القصص وتقمّص الأدوار | `https://api.aionlabs.ai/v1` |

### منصّات تستضيف نماذج مفتوحة

| المزوّد | الحد المجاني | الشروط | Base URL |
| --- | --- | --- | --- |
| [Groq](https://console.groq.com/keys) | 30 RPM، 1,000 RPD، 8,000 TPM، 200,000 TPD | بدون بطاقة | `https://api.groq.com/openai/v1` |
| [OpenRouter](https://openrouter.ai/keys) | 20 RPM، 50 RPD على كل النماذج المجانية معاً (1,000 RPD لمن اشترى 10 أرصدة) | 17 نموذجاً بلاحقة `:free`. المزوّدون المجانيون قد يسجّلون المحادثات للتدريب | `https://openrouter.ai/api/v1` |
| [Cloudflare Workers AI](https://dash.cloudflare.com/profile/api-tokens) | 10,000 Neuron/يوم مشتركة، تتجدد 00:00 UTC | بدون بطاقة، 60+ نموذجاً. عند تجاوز الحد يفشل الطلب ولا تُحاسَب | `https://api.cloudflare.com/client/v4/accounts/{account_id}/ai/v1` |
| [NVIDIA NIM](https://build.nvidia.com/explore/discover) | يختلف لكل نموذج، غير منشور | عضوية NVIDIA Developer المجانية، 100+ نموذج. للتجارب والتطوير فقط | `https://integrate.api.nvidia.com/v1` |
| [Kilo Code](https://app.kilo.ai/profile) | 200 طلب/ساعة لكل IP | بدون مفتاح ولا بطاقة. `kilo-auto/free` يختار نموذجاً مجانياً تلقائياً وقد يمرّ على مزوّدين يسجّلون المحادثات | `https://api.kilo.ai/api/gateway` |
| [OVHcloud AI Endpoints](https://www.ovhcloud.com/en/public-cloud/ai-endpoints/catalog/) | 2 RPM لكل IP لكل نموذج | بدون تسجيل ولا مفتاح. مستضاف في أوروبا | `https://oai.endpoints.kepler.ai.cloud.ovh.net/v1` |
| [AxForge](https://console.axforge.ai/) | 3M توكن كل 30 يوماً، مشتركة | بدون بطاقة. مستضاف في السويد، لا يحفظ المحادثات ولا يدرّب عليها | `https://api.axforge.ai/v1` |
| [Runcrate](https://www.runcrate.ai/dashboard/api-keys) | حصة أسبوعية مشتركة، تتجدد كل اثنين | بدون بطاقة عند الدخول بحساب GitHub عمره 30 يوماً على الأقل | `https://api.runcrate.ai/v1` |
| [Gonka Broker](https://app.gonkabroker.com/signup) | نحو 1M توكن/شهر، مشتركة | بدون بطاقة، يطلب توثيق رقم جوال حقيقي | `https://proxy.gonkabroker.com/v1` |
| [LLM7.io](https://token.llm7.io) | غير منشور | نماذج `turbo` تعمل بدون مفتاح، لكن المزوّد لم يعد يوثّق هذا، فقد يتوقف بلا إشعار | `https://api.llm7.io/v1` |
| [ModelScope](https://modelscope.cn/my/myaccesstoken) | 2,000 RPD إجمالاً، 500 لكل نموذج | يطلب حساب Alibaba Cloud وتوثيق هوية صينية؛ غير عملي من خارج الصين | `https://api-inference.modelscope.cn/v1` |
| [SiliconFlow](https://cloud.siliconflow.cn/account/ak) | غير منشور | يطلب توثيق هوية صينية؛ غير عملي من خارج الصين | `https://api.siliconflow.cn/v1` |

## نماذج بارزة لكل مزوّد

- **Google Gemini:** Gemini 3.8 Flash، 3.6 Flash، 3.5 Flash-Lite، 2.5 Flash، Gemma 4 31B.
- **Groq:** `openai/gpt-oss-120b`، `openai/gpt-oss-20b`، `qwen/qwen3.8-27b`.
- **OpenRouter:** `google/gemma-4-31b-it:free`، `nvidia/nemotron-3-ultra-550b-a55b:free`، `nvidia/nemotron-3.5-super-vl:free`، والموجّه `openrouter/free`.
- **Cohere:** Command A+، Command A، Command A Reasoning، Command R7B Arabic، Aya Expanse 32B.
- **Z AI:** GLM-4.7-Flash، GLM-4.6V-Flash.
- **Cloudflare:** `@cf/meta/llama-3.3-70b-instruct-fp8-fast`، `@cf/openai/gpt-oss-120b`، `@cf/google/gemma-4-26b-a4b-it`.
- **NVIDIA NIM:** `nvidia/nemotron-3-ultra-550b-a55b` وأكثر من 90 نموذجاً آخر.
- **OVHcloud:** Qwen3.5-397B-A17B، gpt-oss-120b، Meta-Llama-3_3-70B-Instruct.
- **AxForge:** qwen3.8-27b، glm-5.3-flash.
- **Runcrate:** `deepseek-ai/DeepSeek-V4.1-Flash`، `zai-org/GLM-5.3`، `openai/gpt-oss-120b`.

جداول النماذج الكاملة (السياق، أقصى مخرجات، نوع المدخلات) في [المصدر](https://github.com/mnfst/awesome-free-llm-apis#provider-apis).

## طريقة الاستخدام

أغلب هذه الواجهات متوافقة مع OpenAI: غيّر `base_url` والمفتاح واسم النموذج فقط.

```python
import os
from openai import OpenAI

client = OpenAI(
    base_url="https://api.groq.com/openai/v1",
    api_key=os.environ["GROQ_API_KEY"],
)
reply = client.chat.completions.create(
    model="openai/gpt-oss-120b",
    messages=[{"role": "user", "content": "اكتب عنواناً لفيديو عن القهوة"}],
)
print(reply.choices[0].message.content)
```

المفتاح يوضع في متغيّر بيئة، لا في ملف داخل المستودع.

## تنبيهات

- **الخصوصية:** الباقات المجانية كثيراً ما تسجّل المحادثات أو تدرّب عليها (Gemini، OpenRouter، Kilo Code، نماذج NVIDIA). لا ترسل عبرها بيانات شخصية أو سرية.
- **الاستخدام التجاري:** Cohere المجاني غير تجاري، وNVIDIA NIM للتجارب فقط.
- **التغيّر:** النماذج تُسحب وتُستبدل باستمرار؛ لا تعتمد على باقة مجانية في شيء يجب ألا يتوقف.
- **ليست بديلاً عن Claude Code:** هذه واجهات لنماذج أخرى تستخدمها في سكربتاتك وتطبيقاتك. Claude ليس ضمن القائمة.
