

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

// ===== i18n =====
let LANG = localStorage.getItem('lang') || 'ar';
const I18N = {"المؤرشفة": "Archived", "📥 أرشفة": "📥 Archive", "📤 إلغاء الأرشفة": "📤 Unarchive", "أداء الموظفين": "Team performance", "الردود": "Replies", "متوسط أول رد": "Avg. first reply", "دقيقة": "min", "ملخص اليوم": "Today's digest", "واردة اليوم": "Inbound today", "صادرة اليوم": "Outbound today", "ردود البوت اليوم": "Bot replies today", "محادثات جديدة اليوم": "New conversations today", "تقييمات اليوم": "Today's ratings", "ردود الفريق اليوم": "Team replies today", "غير مقروءة إجمالًا": "Total unread", "لا ردود يدوية بعد": "No manual replies yet","القسم (رقم الواتساب)": "Department (WhatsApp number)", "بدون ربط - يشوف المسند إليه والمتاح": "No link - sees assigned and unassigned", "القسم": "Department", "🔀 تحويل": "🔀 Transfer", "تحويل المحادثة لقسم آخر:": "Transfer conversation to another department:", "متوسط تقييم العملاء": "Avg. customer rating", "تم التحويل ✓": "Transferred ✓", "لا توجد أقسام أخرى للتحويل": "No other department to transfer to", "رجوع": "Back", "غير مرتبط": "Not linked","تسجيل الدخول": "Sign in", "اسم المستخدم": "Username", "كلمة السر": "Password", "دخول": "Sign in", "منصة واتساب للأعمال": "WhatsApp Business Platform", "💬 منصة واتساب": "WhatsApp Platform", "المحادثات": "Inbox", "القوالب": "Templates", "الحملات": "Campaigns", "جهات الاتصال": "Contacts", "الموظفون": "Team", "التقارير": "Reports", "البوت": "Bot", "خروج": "Log out", "الكل": "All", "غير مقروءة": "Unread", "مسندة إليّ": "Mine", "غير مسندة": "Unassigned", "المغلقة": "Closed", "🔍 بحث بالاسم أو الرقم...": "🔍 Search by name or number...", "اختر محادثة من القائمة": "Pick a conversation from the list", "👤 البيانات": "👤 Details", "🤖 البوت": "🤖 Bot", "الاسم": "Name", "الوسوم (كلمات مفصولة بمسافات)": "Tags (space-separated words)", "ملاحظات عامة عن جهة الاتصال": "General notes about this contact", "حفظ البيانات": "Save details", "تم الحفظ ✓": "Saved ✓", "ملاحظات الفريق على المحادثة (داخلية، لا تصل للعميل)": "Team notes on this conversation (internal, never sent to the customer)", "أضف ملاحظة داخلية...": "Add an internal note...", "إضافة": "Add", "نص فقط": "Text only", "صورة": "Image", "مستند": "Document", "فيديو": "Video", "صوت": "Audio", "رابط ميديا https:// (اختياري)": "Media URL https:// (optional)", "اكتب رسالة... (الرد اليدوي يوقف البوت عن هذه المحادثة)": "Type a message... (a manual reply pauses the bot on this conversation)", "إرسال": "Send", "نوع الميديا": "Media type", "رد جاهز": "Canned reply", "⚡ رد جاهز": "⚡ Canned reply", "قوالب الرسائل": "Message templates", "إنشاء قالب جديد": "Create a new template", "الاسم (إنجليزي صغير بدون مسافات، مثل welcome_offer)": "Name (lowercase English, no spaces, e.g. welcome_offer)", "الفئة": "Category", "تسويق (MARKETING)": "Marketing (MARKETING)", "خدمة (UTILITY)": "Utility (UTILITY)", "توثيق (AUTHENTICATION)": "Authentication (AUTHENTICATION)", "اللغة": "Language", "العربية (ar)": "Arabic (ar)", "الإنجليزية (en_US)": "English (en_US)", "نص الرسالة (للمتغيرات استخدم {{1}} {{2}} ...)": "Message body (use {{1}} {{2}} ... for variables)", "أمثلة المتغيرات بالترتيب، مفصولة بـ | (مطلوبة لو النص فيه متغيرات)": "Variable examples in order, separated by | (required if the body has variables)", "الهيدر (اختياري)": "Header (optional)", "بدون": "None", "نص": "Text", "الفوتر (اختياري)": "Footer (optional)", "الأزرار (اختياري، حتى 3)": "Buttons (optional, up to 3)", "رد سريع": "Quick reply", "رابط": "URL", "اتصال": "Call", "نص الزر": "Button label", "الرابط أو رقم الهاتف": "URL or phone number", "تقديم القالب للمراجعة": "Submit template for review", "ميتا تراجع القالب قبل اعتماده (عادة من دقائق لساعات). الحملات ترسل بالقوالب المعتمدة فقط.": "Meta reviews the template before approval (usually minutes to hours). Campaigns send approved templates only.", "القوالب الحالية": "Current templates", "تحديث": "Refresh", "النص": "Body", "الحالة": "Status", "مثال: مرحبًا {{1}}! عرض خاص لك على {{2}} هذا الأسبوع...": "e.g. Hi {{1}}! A special offer on {{2}} this week...", "أحمد | دورة التصميم": "Ahmed | design course", "نص الهيدر": "Header text", "مثال: أكاديمية غرفة جازان": "e.g. Jazan Chamber Academy", "الحملات الجماعية": "Bulk campaigns", "حملة جديدة": "New campaign", "اسم الحملة": "Campaign name", "القالب المعتمد": "Approved template", "— حمّل القوالب أولًا —": "— Load templates first —", "الأرقام (رقم في كل سطر أو مفصولة بفواصل، بالصيغة الدولية بدون + مثل 9665xxxxxxxx)": "Numbers (one per line or comma-separated, international format without +, e.g. 9665xxxxxxxx)", "أو أضف قسمًا من جهات الاتصال (تاج، اختياري)": "Or add a contact segment (tag, optional)", "مثال: vip": "e.g. vip", "هيدر ميديا للقالب (رابط صورة/مستند https، اختياري — فقط لو القالب له هيدر ميديا)": "Template media header (image/document https URL, optional — only if the template has a media header)", "جدولة الإرسال لوقت لاحق (اختياري)": "Schedule sending for later (optional)", "إنشاء وبدء الإرسال": "Create and start sending", "الإرسال برسالة كل ثانية تقريبًا. القالب يرسل كما هو لكل رقم؛ تجنّب الإزعاج عشان رقمك ما يتبلّغش. من ألغى اشتراكه لا تصله الحملة. لو حددت وقت جدولة، الحملة تبدأ لوحدها في الموعد.": "Sends roughly one message per second. The template goes as-is to every number; avoid spam so your number doesn't get reported. Opted-out contacts are skipped. If you set a schedule time, the campaign starts on its own.", "الإجمالي": "Total", "ناجح": "Sent", "فاشل": "Failed", "الموعد": "Schedule", "↻ إعادة إرسال الفاشل": "↻ Resend failed", "الرقم": "Number", "ملاحظة": "Note", "استيراد جهات اتصال": "Import contacts", "سطر لكل جهة: الرقم، الاسم (اختياري)، الأقسام/التاجات (اختياري)": "One line per contact: number, name (optional), segments/tags (optional)", "9665xxxxxxxx,أحمد محمد,vip": "9665xxxxxxxx,Ahmed Ali,vip", "استيراد": "Import", "رفع ملف CSV": "Upload CSV file", "الرقم بالصيغة الدولية بدون +. الرقم الموجود مسبقًا يتحدّث اسمه وأقسامه. كل رقم يرسل رسالة لصندوق الوارد يتسجّل تلقائيًا.": "Number in international format without +. An existing number gets its name and segments updated. Any number that messages the inbox is registered automatically.", "القائمة": "List", "تصدير CSV": "Export CSV", "الأقسام": "Segments", "يستلم الحملات": "Receives campaigns", "ألغِ التحديد لإيقاف الحملات عن رقم دون حذفه. أي رسالة واردة تحتوي \"إيقاف\" أو \"stop\" تلغي الاشتراك تلقائيًا.": "Uncheck to stop campaigns to a number without deleting it. Any inbound message containing \"stop\" unsubscribes automatically.", "حالة الاتصال بميتا (Webhook)": "Meta connection status (Webhook)", "الرسائل آخر 14 يوم": "Messages, last 14 days", "أنشط المحادثات": "Most active conversations", "الوقت": "Time", "النوع": "Type", "التفاصيل": "Details", "اليوم": "Today", "واردة": "Inbound", "صادرة": "Outbound", "عدد الرسائل": "Messages", "الـ API الخارجي": "External API", "إنشاء مفتاح جديد": "Create a new key", "اسم النظام المستخدم للمفتاح": "Name of the system using this key", "مثال: نظام العضويات": "e.g. membership system", "إنشاء": "Create", "المفتاح يظهر مرة واحدة هنا فقط — انسخه فورًا. الاستخدام: POST إلى": "The key is shown once, here only — copy it now. Usage: POST to", "مع هيدر": "with header", "وجسم": "and body", "أو": "or", "المفاتيح": "Keys", "أنشئ": "Created", "آخر استخدام": "Last used", "إضافة موظف": "Add team member", "اسم المستخدم (إنجليزي بدون مسافات)": "Username (English, no spaces)", "كلمة السر (6 أحرف على الأقل)": "Password (at least 6 characters)", "الدور": "Role", "موظف": "Agent", "مدير": "Admin", "المستخدم": "Username", "نشط": "Active", "الرد الآلي (البوت)": "Auto-reply (Bot)", "البوت مفعّل على كل المحادثات": "Bot enabled on all conversations", "رسالة الترحيب لأول محادثة": "Welcome message for the first conversation", "إرسال رسالة ترحيب تلقائية عند أول رسالة من عميل جديد": "Send an automatic welcome message on a new customer's first message", "حفظ": "Save", "إضافة قاعدة": "Add a rule", "رد مباشر": "Direct reply", "قائمة خيارات مرقّمة": "Numbered options menu", "قائمة خيارات": "Options menu", "زر": "Button", "موقع": "Location", "جهة اتصال": "Contact", "تفاعل": "Reaction", "لو الرسالة تحتوي على (اكتب * للرد على أي رسالة)": "If the message contains (type * to reply to any message)", "مثال: السعر": "e.g. price", "يرد بـ": "Reply with", "مثال: أسعارنا تبدأ من...": "e.g. Our prices start at...", "خيارات القائمة (سطر لكل خيار: رقم | العنوان | الرد)": "Menu options (one line per option: number | label | reply)", "1 | الاشتراكات | تفاصيل الاشتراكات...\n2 | الفعاليات | تفاصيل الفعاليات...": "1 | Memberships | membership details...\n2 | Events | event details...", "إضافة القاعدة": "Add rule", "أول قاعدة تطابق هي اللي بتتنفذ. في القوائم: العميل يضغط زر أو يختار من قائمة واتساب تفاعلية (أو يرد برقم الخيار) فيصله رده. الرد اليدوي من صندوق الوارد يوقف البوت عن المحادثة دي تلقائيًا حتى تعيد تفعيله من رأس المحادثة.": "The first matching rule runs. In a numbered menu, the customer replies with the option number and gets its reply. A manual reply from the inbox pauses the bot on that conversation until you re-enable it from the conversation header.", "القواعد الحالية": "Current rules", "الكلمة المفتاحية": "Keyword", "الرد": "Reply", "الردود الجاهزة (تظهر كاختصار ⚡ في صندوق الرد بالوارد)": "Canned replies (show as the ⚡ shortcut in the inbox reply box)", "العنوان": "Title", "مثال: ترحيب": "e.g. Welcome", "الرد خارج أوقات العمل": "After-hours reply", "تفعيل الرد التلقائي خارج الدوام": "Enable the automatic after-hours reply", "ساعات العمل (بتوقيت السعودية)": "Working hours (Saudi time)", "إلى": "to", "أيام العمل (0=الأحد … 6=السبت، مفصولة بفواصل)": "Working days (0=Sunday … 6=Saturday, comma-separated)", "نص الرد": "Reply text", "حفظ الإعدادات": "Save settings", "يرد مرة واحدة كل 12 ساعة على كل محادثة خارج أوقات العمل، ويتجاوز قواعد البوت الأخرى في تلك الرسالة.": "Replies once every 12 hours per conversation outside working hours, overriding other bot rules for that message.", "القالب": "Template", " (مدير)": " (Admin)", "متصل بميتا": "Connected to Meta", "بيانات ميتا ناقصة": "Meta credentials missing", "صندوق الوارد": "Inbox", "لا محادثات مطابقة": "No matching conversations", "↩️ إعادة فتح المحادثة": "↩️ Reopen conversation", "✔️ إغلاق المحادثة": "✔️ Close conversation", "إعادة تفعيل استقبال الحملات": "Re-enable campaign delivery", "إيقاف الحملات عنه (opt-out)": "Stop campaigns to this contact (opt-out)", "لا ملاحظات بعد": "No notes yet", "فشل الإرسال: ": "Sending failed: ", "مستند مرفق": "Attached document", "🤖 بوت": "🤖 Bot", "لا توجد قوالب بعد": "No templates yet", "تم تقديم القالب لمراجعة ميتا": "Template submitted for Meta review", "تجربة": "Test", "حذف": "Delete", "حذف القالب": "Delete template", "نهائيًا من حساب واتساب؟": "permanently from the WhatsApp account?", "إرسال القالب": "Send template", "تجريبيًا إلى رقم (بالصيغة الدولية بدون +):": "as a test to a number (international format without +):", "تم الإرسال ✓": "Sent ✓", "لا توجد قوالب معتمدة بعد": "No approved templates yet", "قيم المتغيرات بالترتيب (تُرسل واحدة لكل رقم)": "Variable values in order (one sent per number)", "قيمة": "Value", "لا توجد حملات بعد": "No campaigns yet", "مستلمو حملة": "Campaign recipients", "أُعيد إرسال": "Resent", "رسالة فاشلة": "failed message(s)", "لا توجد رسائل فاشلة": "No failed messages", "اتجدولت الحملة لـ": "Campaign scheduled for", "بدأت الحملة لـ": "Campaign started for", "رقم": "number(s)", "لا توجد جهات اتصال بعد": "No contacts yet", "تم استيراد/تحديث": "Imported/updated", "جهة اتصال": "contact(s)", "📋 قائمة": "📋 Menu", "💬 رد": "💬 Reply", "لا توجد قواعد بعد": "No rules yet", "نص يظهر فوق الخيارات": "Text shown above the options", "تم حفظ إعدادات خارج الدوام": "After-hours settings saved", "رسائل واردة": "Inbound messages", "رسائل صادرة": "Outbound messages", "ردود البوت": "Bot replies", "ألغوا الاشتراك": "Opted out", "حملات": "Campaigns", "رسائل حملات ناجحة": "Successful campaign messages", "فاشلة": "Failed", "لا رسائل بعد": "No messages yet", "✓ الـ Webhook يستلم — آخر رسالة واردة: ": "✓ Webhook receiving — last inbound message: ", "⚠ لم تصل أي رسالة عبر الـ Webhook بعد. تأكد من ربط Callback URL في لوحة ميتا.": "⚠ No webhook messages received yet. Make sure the Callback URL is connected in the Meta dashboard.", "رسالة": "Message", "حالة": "Status", "لا أحداث بعد": "No events yet", "لم يستخدم": "Never used", "لا مفاتيح بعد": "No API keys yet", "المفتاح (يظهر مرة واحدة): ": "Key (shown once): ", "لا ردود جاهزة بعد": "No canned replies yet", "العنوان والنص مطلوبان": "Title and body are required", "تم حفظ رسالة الترحيب": "Welcome message saved", "📌 غير مسندة": "📌 Unassigned", "فك الإسناد": "Unassign", "إسناد إليّ": "Assign to me", "كل الأقسام": "All departments", "إعادة تسمية القسم": "Rename department", "اسم القسم الجديد:": "New department name:", "لوحة التحكم": "Dashboard", "إدارة واتساب": "Manage WhatsApp", "التواصل": "Communication", "النظام": "System", "الملف التجاري": "Business profile", "قوالب الرسائل": "Message templates", "إرسال سريع": "Quick send", "المحظورون": "Blocked contacts", "ملخص الاستهلاك": "Usage summary", "المحادثات المباشرة": "Live chat", "إدارة البوت": "ChatBot management", "سجل الاتصال (Webhook)": "Connection log (Webhook)", "سجل الاتصال": "Connection log", "المطورون (API)": "Developers (API)", "واردة اليوم": "Inbound today", "صادرة اليوم": "Outbound today", "ردود البوت اليوم": "Bot replies today", "محادثات مفتوحة": "Open conversations", "أداء الحملات": "Campaign performance", "حالة الحساب": "Account status", "لا بيانات بعد": "No data yet", "الحملة": "Campaign", "أُرسلت": "Sent", "وصلت": "Delivered", "قُرئت": "Read", "التفاعل %": "Engagement %", "بيانات النشاط الظاهرة للعملاء": "Business info shown to customers", "يظهر هذا الملف للعملاء في صفحة حسابك على واتساب.": "This profile is shown to customers on your WhatsApp account page.", "الرقم (القسم)": "Number (department)", "من الرقم (القسم)": "From number (department)", "نبذة (حتى 139 حرف)": "About (up to 139 chars)", "الوصف (حتى 512 حرف)": "Description (up to 512 chars)", "البريد الإلكتروني": "Email", "العنوان": "Address", "المواقع الإلكترونية (حتى 2، مفصولة بفاصلة)": "Websites (up to 2, comma-separated)", "مجال النشاط": "Business category", "حفظ الملف": "Save profile", "تحميل الملف": "Load profile", "تم حفظ الملف التجاري ✓": "Business profile saved ✓", "تعذر تحميل الملف من ميتا": "Could not load the profile from Meta", "أخرى": "Other", "غير ربحي": "Non-profit", "حكومي": "Government", "تعليم": "Education", "خدمات احترافية": "Professional services", "خدمات مالية": "Financial services", "صحة": "Health", "تجزئة": "Retail", "مطاعم": "Restaurants", "سفر وسياحة": "Travel", "فعاليات": "Events", "قالب لأرقام محددة فورًا": "Template to specific numbers now", "إرسال قالب معتمد لقائمة أرقام قصيرة (حتى 100) فورًا، بدون إنشاء حملة.": "Send an approved template to a short list (up to 100) right away, without creating a campaign.", "القالب وقائمة الأرقام مطلوبة": "Template and number list are required", "بدأ الإرسال السريع لـ": "Quick send started for", "المحظورون (ألغوا الاشتراك)": "Blocked (opted out)", "لا محظورين": "No blocked contacts", "إلغاء الحظر": "Unblock", "أي رسالة واردة فيها \"إيقاف\" أو \"stop\" تحظر الرقم تلقائيًا من الحملات.": "Any inbound message containing \"stop\" blocks the number from campaigns automatically.", "الفترات": "Periods", "الفترة": "Period", "آخر 7 أيام": "Last 7 days", "آخر 30 يوم": "Last 30 days", "التوزيع على الأرقام": "Per-number breakdown", "القسم": "Department", "المحادثات": "Conversations", "نشطة": "Live", "مجدولة": "Scheduled", "مكتملة": "Sent", "مسودات": "Drafts", "تحويل لموظف": "Handoff to staff", "📞 تحويل": "📞 Handoff", "تصدير CSV": "Export CSV", "تصدير الحملات CSV": "Export campaigns CSV", "طباعة / حفظ PDF": "Print / Save PDF", "إشعارات المتصفح مفعّلة": "Browser notifications on", "إرفاق صورة أو ملف": "Attach an image or file", "📷 صورة أو ملف من الجهاز": "📷 Image or file from device", "🔗 رابط ميديا (https)": "🔗 Media link (https)", "الصق رابط الميديا (https://...)": "Paste the media link (https://...)", "جارٍ الإرسال...": "Sending...", "الرابط لازم يبدأ بـ https://": "The link must start with https://", "الملف أكبر من 16MB": "File is larger than 16MB", "أمس": "Yesterday", "ملصق": "Sticker", "أنت": "You", "رد عليها": "Reply to it", "وسوم المحادثة": "Conversation labels", "بحث في المحادثة": "Search in conversation", "بحث في المحادثة...": "Search in conversation...", "وسوم مفصولة بمسافات (مثال: مهم عضوية)": "Space-separated labels (e.g. vip membership)", "تسجيل رسالة صوتية": "Record a voice note", "جارٍ التسجيل...": "Recording...", "إلغاء": "Cancel", "إرسال ➤": "Send ➤", "الميكروفون غير متاح — اسمح بالوصول من إعدادات المتصفح": "Microphone unavailable — allow access in the browser settings", "رفع ملف CSV/Excel": "Upload CSV/Excel file", "تعذر قراءة ملف الإكسل — احفظه كـ CSV وجرب تاني": "Could not read the Excel file — save it as CSV and try again", "تفعيل إشعارات الرسائل الجديدة": "Enable new-message notifications", "محادثة جديدة": "New conversation", "رسالة جديدة من": "New message from", "قاعدة \"تحويل لموظف\" توقف البوت عن المحادثة ليتولاها الفريق (الرد اختياري).": "A \"handoff\" rule pauses the bot on the conversation so the team takes over (reply optional).", "المساعدة": "Help", "⬇ تحميل نسخة احتياطية كاملة (JSON)": "⬇ Download full backup (JSON)", "🕐 رد حر متاح": "🕐 Free-form replies open", "⚠ انتهت نافذة الـ 24 ساعة — يلزم قالب معتمد": "⚠ 24-hour window closed — approved template required", "آخر رسالة من العميل: ": "Customer's last message: ", "جودة الرقم": "Number quality", "ممتازة": "Excellent", "متوسطة": "Medium", "منخفضة": "Low", "حد الإرسال": "Messaging limit", "جودة الرقم عند ميتا": "Number quality at Meta", "🛡️ حماية من الحظر: الإرسال بإيقاع متغير (1-3 ثواني بين الرسايل) يحاكي السلوك الطبيعي، والحملة بتقف تلقائيًا لو نسبة الفشل عدّت 30٪ بعد أول 10 رسايل، وأي عميل يرد بـ«إيقاف» أو «stop» أو «إلغاء الاشتراك» بيتم حظره فورًا من كل الحملات.": "🛡️ Anti-ban safeguards: variable pacing (1-3s between messages) mimics natural behavior, campaigns auto-pause if failures exceed 30% after the first 10 sends, and any customer replying with a stop word is instantly blocked from all campaigns.", "انتهت صلاحية الترخيص": "License expired", "الإرسال متوقف. جدّد الاشتراك من البائع. القراءة والتصدير يعملان.": "Sending is paused. Renew via your vendor. Reading and export still work.", "إدخال كود التجديد": "Enter renewal code", "الترخيص ينتهي خلال": "License expires in", "يوم": "day(s)", "اطلب التجديد من البائع": "ask your vendor for a renewal"};
const STATUS_LABELS = {
  APPROVED: ['معتمد', 'Approved'], PENDING: ['قيد المراجعة', 'Pending'], REJECTED: ['مرفوض', 'Rejected'],
  draft: ['مسودة', 'Draft'], scheduled: ['مجدولة', 'Scheduled'], running: ['قيد الإرسال', 'Running'],
  done: ['مكتملة', 'Done'], failed: ['فاشلة', 'Failed'], pending: ['معلّقة', 'Pending'], paused: ['موقوفة تلقائيًا ⚠', 'Auto-paused ⚠'],
  sent: ['أُرسلت', 'Sent'], delivered: ['سُلّمت', 'Delivered'], read: ['قُرأت', 'Read'], skipped: ['تم تخطيها', 'Skipped'],
};
const statusLabel = (s) => (STATUS_LABELS[s] ? STATUS_LABELS[s][LANG === 'ar' ? 0 : 1] : s);
const t9n = (s) => (LANG === 'en' ? (I18N[s] ?? s) : s);
const origText = new WeakMap();
function applyLang() {
  document.documentElement.lang = LANG;
  document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  const skip = new Set(['SCRIPT', 'STYLE']);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (skip.has(n.parentElement?.tagName)) continue;
    const t = n.nodeValue.trim();
    if (!t) continue;
    if (!origText.has(n)) { if (/[\u0600-\u06FF]/.test(t)) origText.set(n, n.nodeValue); else continue; }
    const orig = origText.get(n);
    const key = orig.trim();
    n.nodeValue = LANG === 'en' ? (I18N[key] !== undefined ? I18N[key] : orig) : orig;
  }
  document.querySelectorAll('[placeholder]').forEach((el) => {
    if (!el.dataset.arPh) { if (/[\u0600-\u06FF]/.test(el.placeholder)) el.dataset.arPh = el.placeholder; else return; }
    el.placeholder = LANG === 'en' ? (I18N[el.dataset.arPh] ?? el.dataset.arPh) : el.dataset.arPh;
  });
  document.querySelectorAll('[title]').forEach((el) => {
    if (!el.dataset.arT) { if (/[\u0600-\u06FF]/.test(el.title)) el.dataset.arT = el.title; else return; }
    el.title = LANG === 'en' ? (I18N[el.dataset.arT] ?? el.dataset.arT) : el.dataset.arT;
  });
  const lb = document.getElementById('langBtn');
  if (lb) lb.textContent = LANG === 'ar' ? 'English' : 'العربية';
  document.title = LANG === 'ar' ? (BRAND ? BRAND + ' | منصة واتساب' : 'منصة واتساب للأعمال') : (BRAND ? BRAND + ' | WhatsApp Platform' : 'WhatsApp Business Platform');
}
document.getElementById('langBtn')?.addEventListener('click', () => {
  localStorage.setItem('lang', LANG === 'ar' ? 'en' : 'ar');
  location.reload();
});
let BRAND = '';
applyLang();

let me = null;
const showLogin = (show) => { $('loginOverlay').hidden = !show; };
async function applyBrand() {
  try {
    const b = await fetch('/api/public/brand').then((r) => r.json());
    BRAND = (b.brand || '').trim();
    const lic = (b.licensee || '').trim();
    const el = $('loginLicensee');
    if (el && lic) { el.textContent = 'مرخّصة لـ ' + lic; el.hidden = false; }
  } catch { BRAND = ''; }
  const label = BRAND || 'منصة واتساب للأعمال';
  $('headBrandSub').textContent = label;
  $('loginBrandSub').textContent = label;
  $('brandInitLogin').textContent = (BRAND || 'و').trim()[0];
  $('brandInitHead').textContent = (BRAND || 'و').trim()[0];
  document.title = LANG === 'ar' ? (BRAND ? BRAND + ' | منصة واتساب' : 'منصة واتساب للأعمال') : (BRAND ? BRAND + ' | WhatsApp Platform' : 'WhatsApp Business Platform');
}
const api = async (url, opts) => {
  const res = await fetch(url, opts ? { method: opts.method || 'POST', headers: { 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined } : undefined);
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.includes('/auth/')) { showLogin(true); throw Object.assign(new Error(data.error || res.status), { data, auth: true }); }
  if (!res.ok) throw Object.assign(new Error(data.error || res.status), { data });
  return data;
};

$('licenseForm').onsubmit = async (e) => {
  e.preventDefault();
  $('licErr').style.display = 'none';
  try {
    const r = await fetch('/api/license/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: $('licKey').value.trim() }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || r.status);
    location.reload();
  } catch (err) {
    $('licErr').textContent = err.message;
    $('licErr').style.display = 'block';
  }
};

$('setupForm').onsubmit = async (e) => {
  e.preventDefault();
  $('setupErr').style.display = 'none';
  try {
    await fetch('/api/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand_name: $('suBrand').value.trim(),
        username: $('suUser').value.trim(),
        name: $('suName').value.trim(),
        password: $('suPass').value,
        phone_number_id: $('suPn').value.trim(),
        waba_id: $('suWaba').value.trim(),
        wa_token: $('suToken').value.trim(),
        wa_verify_token: $('suVerify').value.trim(),
      }),
    }).then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || r.status); return d; });
    location.reload();
  } catch (err) {
    $('setupErr').textContent = err.message;
    $('setupErr').style.display = 'block';
  }
};

let guideProgress = {};
async function loadGuide() {
  try {
    const g = await api('/api/guide');
    guideProgress = g.progress || {};
    document.querySelectorAll('.guide-step').forEach((el) => {
      const st = el.dataset.step;
      const cb = el.querySelector('input[type=checkbox]');
      const auto = st === 's5' && g.meta_ready;
      cb.checked = auto || Boolean(guideProgress[st]);
      cb.disabled = auto;
      el.classList.toggle('done', cb.checked);
    });
    $('gsAuto5').hidden = !g.meta_ready;
    $('guideHookUrl').textContent = location.origin + '/webhook';
    const doneCount = document.querySelectorAll('.guide-step.done').length;
    $('guideBanner').hidden = g.meta_ready || doneCount >= 7;
  } catch {}
}
document.querySelectorAll('.guide-step input[type=checkbox]').forEach((cb) => {
  cb.onchange = async () => {
    const el = cb.closest('.guide-step');
    const st = el.dataset.step;
    el.classList.toggle('done', cb.checked);
    guideProgress[st] = cb.checked;
    try {
      await api('/api/guide', { body: { step: st, done: cb.checked } });
    } catch {}
  };
});
$('guideBannerBtn').onclick = () => {
  document.querySelector('nav button[data-view=guide]').click();
};

async function loadMetaSettings() {
  try {
    const m = await api('/api/settings/meta');
    $('mtBrand').value = m.brand_name || '';
    $('mtPn').value = m.phone_number_id || '';
    $('mtWaba').value = m.waba_id || '';
    $('mtVerify').value = m.wa_verify_token || '';
    $('mtTokenHint').textContent = m.wa_token_masked ? `(الحالي: ${m.wa_token_masked})` : '(غير مُدخل بعد)';
    $('mtSecretHint').textContent=m.wa_app_secret_configured?'(محفوظ، لا يعرض)':'(مطلوب لحماية الوارد)';
    $('mtHookUrl').textContent = location.origin + '/webhook';
  } catch {}
}
$('mtVerifyNumber').onclick=async()=>{const b=$('mtVerifyNumber');b.disabled=true;try{await api('/api/phone-numbers/verify-configured',{body:{}});$('mtNumberStatus').textContent='تم التحقق من الرقم. لم ترسل أي رسالة.';phoneNumberSignature='';await loadPhoneNumbers();}catch(e){$('mtNumberStatus').textContent=e.message;}finally{b.disabled=false;}};
$('mtSave').onclick = async () => {
  $('metaErr').style.display = 'none';
  try {
    const body = {
      brand_name: $('mtBrand').value.trim(),
      phone_number_id: $('mtPn').value.trim(),
      waba_id: $('mtWaba').value.trim(),
      wa_verify_token: $('mtVerify').value.trim(),
    };
    if ($('mtToken').value.trim()) body.wa_token = $('mtToken').value.trim();
    if($('mtSecret').value.trim())body.wa_app_secret=$('mtSecret').value.trim();
    await api('/api/settings/meta', { body });
    $('mtSecret').value='';
    $('mtToken').value = '';
    await applyBrand();
    await loadMetaSettings();
    alert(t9n('تم الحفظ'));
  } catch (err) {
    $('metaErr').textContent = err.message;
    $('metaErr').style.display = 'block';
  }
};

$('loginForm').onsubmit = async (e) => {
  e.preventDefault();
  $('loginErr').style.display = 'none';
  try {
    const r = await api('/api/auth/login', { body: { username: $('loginUser').value.trim(), password: $('loginPass').value } });
    $('loginPass').value = '';
    showLogin(false);
    await initMe(r.agent);
    loadHealth(); loadConvos(); loadPhoneNumbers(); loadDashboard(); loadGuide().catch(() => {});
  } catch (err) {
    $('loginErr').textContent = err.message;
    $('loginErr').style.display = 'block';
  }
};

$('logoutBtn').onclick = async () => {
  await api('/api/auth/logout', { body: {} }).catch(() => {});
  location.reload();
};

async function initMe(agent) {
  me = agent;
  $('notifBtn').hidden = false;
  renderNotifBtn();
  $('meBadge').textContent = agent.name + (agent.role === 'admin' ? t9n(' (مدير)') : '');
  $('logoutBtn').hidden = false;
  $('agentsNav').hidden = agent.role !== 'admin';
  $('apiNav').hidden = agent.role !== 'admin';
  $('ecommerceNav').hidden = agent.role !== 'admin';
  if (agent.role !== 'admin') {
    const n=document.querySelector('[data-view=templates]'); if(n)n.hidden=true;
    $('whEvents').closest('.card').hidden=true;
    $('view-reports').querySelector('h2').textContent='تقارير القسم';
    const notice=document.createElement('div');notice.className='hint';notice.style.cssText='background:#eef4fc;padding:12px;border-radius:10px;margin-bottom:14px';notice.textContent=agent.phone_number_id?'هذه الإعدادات والبيانات تخص قسم حساب الموظف فقط. إدارة البوت لا تغيّر إعدادات الأقسام الأخرى.':'حساب الموظف غير مربوط بقسم. لا وصول لبيانات الأقسام حتى يحدد المدير القسم.';
    document.querySelector('#view-bot .page').prepend(notice);
  }
  if (agent.role === 'admin') {
    loadAgents();
    api('/api/admin/security-status').then(status=>{
      if(!status.signature_enforced){const n=document.createElement('div');n.className='hint';n.style.cssText='background:#fff4d4;color:#644400;padding:8px 16px;text-align:center';n.textContent='تنبيه للمدير: الوارد مرفوض حتى تضبط App Secret الصحيح. فصل صلاحيات الموظفين لا يغني عن حماية مصدر الوارد.';document.querySelector('#view-dashboard .page').prepend(n);}
    }).catch(()=>{});
  }
}

async function loadAgents() {
  try {
    api('/api/agents/stats').then(({ stats }) => {
      document.querySelector('#agStatsTable tbody').innerHTML = (stats ?? []).map((a) =>
        `<tr><td>${esc(a.name)}</td><td>${a.dept ? esc(deptLabel(a.dept) || a.dept) : '—'}</td><td>${a.replies}</td><td>${a.avg_first_response_min != null ? a.avg_first_response_min + ' ' + t9n('دقيقة') : '—'}</td></tr>`
      ).join('') || `<tr><td colspan="4" style="color:var(--muted)">${t9n('لا ردود يدوية بعد')}</td></tr>`;
    }).catch(() => {});
    const { agents } = await api('/api/agents');
    agentList = agents;
    const deptSel = $('agDept');
    deptSel.innerHTML = `<option value="">${t9n('بدون ربط - لا وصول لبيانات الأقسام')}</option>` +
      phoneNumbers.map((p) => `<option value="${esc(p.phone_number_id)}">${esc(p.label || p.display_number || p.phone_number_id)}</option>`).join('');
    const tb = document.querySelector('#agTable tbody');
    tb.innerHTML = '';
    for (const a of agents) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td dir="ltr">${esc(a.username)}</td><td>${esc(a.name)}</td><td>${a.role === 'admin' ? t9n('مدير') : t9n('موظف')}</td><td>${a.phone_number_id ? esc(deptLabel(a.phone_number_id) || a.phone_number_id) : t9n('غير مرتبط')}</td><td><input type="checkbox" ${a.active ? 'checked' : ''} onchange="toggleAgent(${a.id}, this.checked)" /></td>`;
      tb.appendChild(tr);
    }
  } catch {}
}
let agentList = [];

$('agAdd').onclick = async () => {
  $('agErr').style.display = 'none';
  try {
    await api('/api/agents', { body: { username: $('agUser').value.trim(), name: $('agName').value.trim(), password: $('agPass').value, role: $('agRole').value, phone_number_id: $('agDept').value || null } });
    $('agUser').value = $('agName').value = $('agPass').value = '';
    loadAgents();
  } catch (err) {
    $('agErr').textContent = err.message;
    $('agErr').style.display = 'block';
  }
};

async function toggleAgent(id, active) { await api(`/api/agents/${id}/toggle`, { body: { active } }); }
window.toggleAgent = toggleAgent;

async function assignTo(agentId) {
  if (!currentWaId) return;
  await api(`/api/conversations/${currentWaId}/assign`, { body: { agent_id: agentId, pn: currentPn } });
  loadConvos();
  renderAssignArea(agentId ? (agentList.find((a) => a.id === agentId)?.name ?? '') : null);
}

function renderAssignArea(assignedName, assignedId) {
  const el = $('assignArea');
  if (!me) { el.innerHTML = ''; return; }
  let html = assignedName ? `📌 ${assignedName}` : t9n('📌 غير مسندة');
  if (me.role === 'admin' && agentList.length) {
    html += ` <select id="assignSel" style="width:auto;padding:2px 6px;font-size:12px"><option value="">${t9n('فك الإسناد')}</option>${agentList.filter((a) => a.active).map((a) => `<option value="${a.id}" ${a.id === assignedId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`;
  } else if (!assignedName) {
    html += ` <button class="btn secondary" style="padding:2px 10px;font-size:12px;margin:0" onclick="assignTo(${me.id})">${t9n('إسناد إليّ')}</button>`;
  } else if (assignedId === me.id) {
    html += ` <button class="btn secondary" style="padding:2px 10px;font-size:12px;margin:0" onclick="assignTo(null)">${t9n('فك الإسناد')}</button>`;
  }
  el.innerHTML = html;
  const sel = $('assignSel');
  if (sel) sel.onchange = () => assignTo(sel.value ? Number(sel.value) : null);
}
window.assignTo = assignTo;
const fmtTime = (ms) => new Date(ms).toLocaleString(LANG === 'ar' ? 'ar' : 'en', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' });
const linkify = (value) => {
  const text=String(value??'');let out='',start=0;
  for(const match of text.matchAll(/https?:\/\/[^\s<>"']+/g)){
    out+=esc(text.slice(start,match.index));
    try {const u=new URL(match[0]);out+='<a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer" dir="ltr">'+esc(match[0])+'</a>';}
    catch {out+=esc(match[0]);}
    start=match.index+match[0].length;
  }
  return out+esc(text.slice(start));
};
const dayLabel = (ms) => {
  const d = new Date(ms);
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return t9n('اليوم');
  if (d.toDateString() === yest.toDateString()) return t9n('أمس');
  return d.toLocaleDateString(LANG === 'ar' ? 'ar' : 'en', { weekday: 'long', day: 'numeric', month: 'long' });
};
const MEDIA_LABELS = () => ({ image: '📷 ' + t9n('صورة'), document: '📄 ' + t9n('مستند'), video: '🎥 ' + t9n('فيديو'), audio: '🎤 ' + t9n('صوت'), voice: '🎤 ' + t9n('صوت'), sticker: '😀 ' + t9n('ملصق'), interactive: '📋 ' + t9n('قائمة خيارات'), button: '📋 ' + t9n('زر'), location: '📍 ' + t9n('موقع'), contacts: '👤 ' + t9n('جهة اتصال'), reaction: '❤️ ' + t9n('تفاعل') });
const previewText = (s2) => {
  const mm = /^\[(.+)\]$/.exec(s2 || '');
  return mm ? (MEDIA_LABELS()[mm[1]] ?? s2) : s2;
};
const msgLabel = (t) => MEDIA_LABELS()[t] ?? ('[' + t + ']');

// التبويبات
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('nav button').forEach((x) => x.classList.remove('active'));
  document.querySelectorAll('.view').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  $('view-' + b.dataset.view).classList.add('active');
  if (b.dataset.view === 'ecommerce') window.loadEcommerce();
  if (b.dataset.view === 'guide') loadGuide();
  if (b.dataset.view === 'dashboard') { loadDashboard(); loadGuide(); }
  if (b.dataset.view === 'profile') loadProfile();
  if (b.dataset.view === 'quick') loadQuick();
  if (b.dataset.view === 'blocked') loadBlocked();
  if (b.dataset.view === 'usage') loadUsage();
  if (b.dataset.view === 'templates') loadTemplates();
  if (b.dataset.view === 'campaigns') { loadCampaigns(); loadApprovedTemplates(); }
  if (b.dataset.view === 'contacts') loadContacts();
  if (b.dataset.view === 'agents') loadAgents();
  if (b.dataset.view === 'reports') loadReports();
  if (b.dataset.view === 'api') { loadKeys(); loadMetaSettings(); }
  if (b.dataset.view === 'bot') { loadBot(); loadCanned(); loadWelcome(); }
}));

// ===== لوحة التحكم =====
async function loadDailyDigest() {
  try {
    const d = await api('/api/admin/daily-summary');
    const item = (t, v) => `<div>• ${t}: <b>${v ?? 0}</b></div>`;
    $('dailyDigest').innerHTML =
      item(t9n('واردة اليوم'), d.inbound_today) + item(t9n('صادرة اليوم'), d.outbound_today) +
      item(t9n('ردود البوت اليوم'), d.bot_today) + item(t9n('محادثات جديدة اليوم'), d.new_convos_today) +
      item(t9n('غير مقروءة إجمالًا'), d.unread) +
      item(t9n('تقييمات اليوم'), d.csat_today + (d.csat_avg_today != null ? ` (${d.csat_avg_today} ⭐)` : '')) +
      (d.team_replies_today?.length
        ? `<div style="margin-top:6px"><b>${t9n('ردود الفريق اليوم')}:</b> ` + d.team_replies_today.map((r) => `${esc(r.sender)} (${r.n})`).join('، ') + `</div>`
        : '');
  } catch {}
}

async function loadDashboard() {
  loadDailyDigest();
  try {
    const [u, r, h] = await Promise.all([api('/api/usage'), api('/api/reports/summary'), api('/api/health')]);
    const card = (t, v) => `<div class="card"><h3>${t}</h3><div class="stat-num">${v ?? 0}</div></div>`;
    $('dashCards').innerHTML =
      card(t9n('واردة اليوم'), u.today.inbound) + card(t9n('صادرة اليوم'), u.today.outbound + u.today.bot) +
      card(t9n('ردود البوت اليوم'), u.today.bot) + card(t9n('محادثات مفتوحة'), u.openConversations) +
      card(t9n('جهات الاتصال'), u.contacts) + card(t9n('رسائل حملات ناجحة'), u.campaignMessages);
    const days = [...(r.perDay ?? [])].reverse();
    const max = Math.max(1, ...days.map((d) => Math.max(d.inbound, d.outbound)));
    $('dashBars').innerHTML = days.map((d) =>
      `<div class="bar-col"><div class="bar-pair"><div class="bar bin" style="height:${Math.round((d.inbound / max) * 100)}%"></div><div class="bar bout" style="height:${Math.round((d.outbound / max) * 100)}%"></div></div><div class="bar-lbl">${String(d.day).slice(5)}</div></div>`
    ).join('') || '<div style="color:var(--muted);padding:20px">' + t9n('لا بيانات بعد') + '</div>';
    const camps = await api('/api/campaigns');
    const tb = document.querySelector('#dashCamps tbody');
    tb.innerHTML = (camps.campaigns ?? []).slice(0, 5).map((c) =>
      `<tr><td>${esc(c.name)}</td><td>${c.total}</td><td>${c.sent}</td><td>${c.delivered}</td><td>${c.read}</td><td>${c.failed}</td><td class="eng">${c.sent ? Math.round((c.read / c.sent) * 100) + '%' : '—'}</td></tr>`
    ).join('') || '<tr><td colspan="7" style="color:var(--muted)">' + t9n('لا توجد حملات بعد') + '</td></tr>';
    $('dashHealth').innerHTML = h.configured ? `<span style="color:var(--ok)">${t9n('متصل بميتا')}</span>` : `<span style="color:var(--warn)">${t9n('بيانات ميتا ناقصة')}</span>`;
    await loadPhoneNumbers();
    let quality = [];
    try { const q = await api('/api/numbers/quality'); quality = q.quality ?? []; } catch {}
    const RATING = { GREEN: ['ممتازة', 'var(--ok)'], YELLOW: ['متوسطة', 'var(--warn)'], RED: ['منخفضة', 'var(--bad)'] };
    $('dashNumbers').innerHTML = phoneNumbers.map((p) => {
      const q = quality.find((x) => x.phone_number_id === p.phone_number_id);
      let qBadge = '';
      if (q?.quality_rating) {
        const r = RATING[q.quality_rating] ?? [q.quality_rating, 'var(--muted)'];
        const tier = q.messaging_limit_tier ? ` · ${t9n('حد الإرسال')}: ${String(q.messaging_limit_tier).replace(/^TIER_/, '')}` : '';
        qBadge = ` <span title="${t9n('جودة الرقم عند ميتا')}" style="font-size:11px;padding:1px 7px;border-radius:999px;color:#fff;background:${r[1]}">${t9n('جودة الرقم')}: ${t9n(r[0])}${tier}</span>`;
      }
      return `<span class="chip dept-chip" style="cursor:default">${esc(p.label || p.display_number || p.phone_number_id)}${p.is_default ? ' ★' : ''}${p.display_number ? ` <span dir="ltr" style="opacity:.7">${esc(p.display_number)}</span>` : ''}${qBadge}</span>`;
    }).join(' ');
  } catch {}
}
window.loadDashboard = loadDashboard;

// ===== الملف التجاري =====
function fillNumberSelect(sel) {
  sel.innerHTML = phoneNumbers.map((p) => `<option value="${esc(p.phone_number_id)}">${esc(p.label || p.display_number || p.phone_number_id)}</option>`).join('');
}
async function loadProfile() {
  $('profErr').style.display = 'none';
  await loadPhoneNumbers();
  fillNumberSelect($('profNumber'));
  try {
    const { profile } = await api('/api/business-profile?pn=' + encodeURIComponent($('profNumber').value || ''));
    $('profAbout').value = profile?.about ?? '';
    $('profDesc').value = profile?.description ?? '';
    $('profEmail').value = profile?.email ?? '';
    $('profAddress').value = profile?.address ?? '';
    $('profSites').value = (profile?.websites ?? []).join(', ');
    if (profile?.vertical) $('profVertical').value = profile.vertical;
  } catch (err) {
    $('profErr').textContent = t9n('تعذر تحميل الملف من ميتا') + ': ' + err.message;
    $('profErr').style.display = 'block';
  }
}
$('profNumber').onchange = () => loadProfile();
$('profLoad').onclick = () => loadProfile();
$('profSave').onclick = async () => {
  $('profErr').style.display = 'none';
  try {
    const websites = $('profSites').value.split(',').map((w) => w.trim()).filter(Boolean);
    await api('/api/business-profile', { body: {
      phone_number_id: $('profNumber').value || null,
      about: $('profAbout').value.trim(),
      description: $('profDesc').value.trim(),
      email: $('profEmail').value.trim(),
      address: $('profAddress').value.trim(),
      websites,
      vertical: $('profVertical').value,
    } });
    alert(t9n('تم حفظ الملف التجاري ✓'));
  } catch (err) {
    $('profErr').textContent = err.message;
    $('profErr').style.display = 'block';
  }
};

// ===== إرسال سريع =====
async function loadQuick() {
  $('quickErr').style.display = 'none';
  await loadPhoneNumbers();
  fillNumberSelect($('quickNumber'));
  try {
    const { templates } = await api('/api/templates');
    const approved = templates.filter((t) => t.status === 'APPROVED');
    const sel = $('quickTemplate');
    sel.innerHTML = approved.length ? '' : '<option value="">' + t9n('لا توجد قوالب معتمدة بعد') + '</option>';
    for (const t of approved) sel.innerHTML += `<option value="${esc(t.name)}" data-lang="${esc(t.language)}">${esc(t.name)} (${esc(t.language)})</option>`;
    const showPreview = () => {
      const t = approved.find((x) => x.name === sel.value);
      const body = (t?.components ?? []).find((c) => c.type === 'BODY')?.text ?? '';
      $('quickTplPreview').style.display = body ? 'block' : 'none';
      $('quickTplPreview').textContent = body;
    };
    sel.onchange = showPreview;
    showPreview();
  } catch {}
}
$('quickSend').onclick = async () => {
  $('quickErr').style.display = 'none';
  const sel = $('quickTemplate');
  const tpl = sel.value;
  const lang = sel.selectedOptions[0]?.dataset.lang || 'ar';
  if (!tpl || !$('quickNumbers').value.trim()) {
    $('quickErr').textContent = t9n('القالب وقائمة الأرقام مطلوبة');
    $('quickErr').style.display = 'block';
    return;
  }
  try {
    const r = await api('/api/quick-send', { body: {
      template_name: tpl, language_code: lang, numbers: $('quickNumbers').value,
      header_link: $('quickHeaderLink').value.trim() || null, header_type: $('quickHeaderType').value,
      phone_number_id: $('quickNumber').value || null,
    } });
    $('quickNumbers').value = $('quickHeaderLink').value = '';
    alert(t9n('بدأ الإرسال السريع لـ') + ' ' + r.total + ' ' + t9n('رقم'));
  } catch (err) {
    $('quickErr').textContent = err.message;
    $('quickErr').style.display = 'block';
  }
};

// ===== المحظورون =====
async function loadBlocked() {
  try {
    const { contacts } = await api('/api/contacts');
    const blocked = (contacts ?? []).filter((c) => c.opted_out);
    const tb = document.querySelector('#blockedTable tbody');
    tb.innerHTML = blocked.map((c) =>
      `<tr><td dir="ltr">${esc(c.phone)}</td><td>${esc(c.name || '—')}</td><td><button class="btn secondary" style="padding:4px 12px;font-size:12px" onclick="unblockContact(${esc(JSON.stringify(c.phone))})">${t9n('إلغاء الحظر')}</button></td></tr>`
    ).join('') || '<tr><td colspan="3" style="color:var(--muted)">' + t9n('لا محظورين') + '</td></tr>';
  } catch {}
}
async function unblockContact(phone) {
  await api(`/api/contacts/${phone}/optout`, { body: { opted_out: false } });
  loadBlocked();
}
window.unblockContact = unblockContact;
window.loadBlocked = loadBlocked;

// ===== ملخص الاستهلاك =====
async function loadUsage() {
  try {
    const u = await api('/api/usage');
    const row = (t, d) => `<tr><td>${t}</td><td>${d.inbound}</td><td>${d.outbound}</td><td>${d.bot}</td></tr>`;
    document.querySelector('#usageTable tbody').innerHTML =
      row(t9n('اليوم'), u.today) + row(t9n('آخر 7 أيام'), u.last7) + row(t9n('آخر 30 يوم'), u.last30);
    document.querySelector('#usageNumbers tbody').innerHTML = (u.perNumber ?? []).map((n) =>
      `<tr><td>${esc(n.label || n.phone_number_id || '—')}</td><td>${n.inbound}</td><td>${n.outbound}</td></tr>`
    ).join('') || '<tr><td colspan="3" style="color:var(--muted)">—</td></tr>';
    const card = (t, v) => `<div class="card"><h3>${t}</h3><div class="stat-num">${v ?? 0}</div></div>`;
    $('usageCards').innerHTML =
      card(t9n('المحادثات'), u.conversations) + card(t9n('محادثات مفتوحة'), u.openConversations) +
      card(t9n('جهات الاتصال'), u.contacts) + card(t9n('ألغوا الاشتراك'), u.optedOut) +
      card(t9n('رسائل حملات ناجحة'), u.campaignMessages) +
      card(t9n('متوسط تقييم العملاء'), u.csat && u.csat.avg != null ? `${u.csat.avg} ⭐ (${u.csat.count})` : '—');
  } catch {}
}
window.loadUsage = loadUsage;

async function loadHealth() {
  try {
    const h = await api('/api/health');
    $('health').textContent = h.configured ? t9n('متصل بميتا') : t9n('بيانات ميتا ناقصة');
    $('health').className = h.configured ? 'ok' : 'bad';
  } catch {}
}

// ===== المحادثات =====
let currentWaId = null;
const statusMark = (m) => {
  if (m.direction !== 'outbound') return '';
  const marks = { sent: '✓', delivered: '✓✓', read: '✓✓', failed: '✗' };
  const cls = m.status === 'read' ? 'status-read' : '';
  return ` <span class="${cls}">${marks[m.status] || ''}</span>`;
};

let lastConversations = [];
let convoFilter = 'all';
let notifOn = localStorage.getItem('notifOn') === '1';
let knownUnread = null;
function beep() {
  try {
    const ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = 880; g.gain.value = 0.06;
    o.start(); o.stop(ctx.currentTime + 0.18);
  } catch {}
}
function renderNotifBtn() {
  const b = $('notifBtn');
  if (!b) return;
  b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4"/></svg>';
  b.setAttribute('aria-label', notifOn ? 'الإشعارات مفعّلة' : 'تفعيل الإشعارات');
  b.style.opacity = notifOn ? '1' : '.65';
  b.title = notifOn ? t9n('إشعارات المتصفح مفعّلة') : t9n('تفعيل إشعارات الرسائل الجديدة');
}
$('notifBtn').onclick = async () => {
  if (!notifOn && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
  notifOn = !notifOn;
  localStorage.setItem('notifOn', notifOn ? '1' : '0');
  renderNotifBtn();
};
function notifyNewMessages(conversations) {
  const cur = new Map(conversations.map((c) => [c.wa_id + '|' + (c.phone_number_id ?? ''), c.unread || 0]));
  if (knownUnread !== null) {
    for (const c of conversations) {
      const k = c.wa_id + '|' + (c.phone_number_id ?? '');
      const prev = knownUnread.get(k) ?? 0;
      if ((c.unread || 0) > prev && !(c.wa_id === currentWaId && (c.phone_number_id ?? defaultPnId) === currentPn && !document.hidden)) {
        beep();
        if (notifOn && 'Notification' in window && Notification.permission === 'granted') {
          const title = prev === 0 && !knownUnread.has(k) ? t9n('محادثة جديدة') : t9n('رسالة جديدة من') + ' ' + (c.name || c.wa_id);
          try { new Notification(title, { body: (c.last_message || '').slice(0, 90), icon: '/logo.png' }); } catch {}
        }
      }
    }
  }
  knownUnread = cur;
}
let phoneNumbers = [];
let defaultPnId = null;
let phoneNumberSignature = null;
let deptFilter = 'all';
let currentPn = null;
async function loadPhoneNumbers() {
  try {
    const d = await api('/api/phone-numbers');
    const signature=JSON.stringify(d);if(signature===phoneNumberSignature)return;phoneNumberSignature=signature;
    phoneNumbers = d.phone_numbers ?? [];
    defaultPnId = d.default_id ?? null;
    renderDeptChips();
  } catch {}
}
function deptLabel(pnId) {
  const p = phoneNumbers.find((x) => x.phone_number_id === pnId);
  return p?.label || '';
}
function renderDeptChips() {
  const el = $('deptFilters');
  if (!el) return;
  let html = `<button class="chip dept-chip${deptFilter === 'all' ? ' active' : ''}" data-dept="all">${t9n('كل الأقسام')}</button>`;
  for (const p of phoneNumbers) {
    html += `<button class="chip dept-chip${deptFilter === p.phone_number_id ? ' active' : ''}" data-dept="${esc(p.phone_number_id)}">${esc(p.label || p.display_number || p.phone_number_id)}${p.is_default ? ' ★' : ''}</button>`;
  }
  html += `<button class="chip dept-chip" id="deptRenameBtn" title="${t9n('إعادة تسمية القسم')}">✏️</button>`;
  el.innerHTML = html;
  el.querySelectorAll('[data-dept]').forEach((b) => (b.onclick = () => { deptFilter = b.dataset.dept; renderDeptChips(); renderConvos(); }));
  $('deptRenameBtn').onclick = renameDept;
}
async function renameDept() {
  const target = deptFilter === 'all' ? (defaultPnId ?? phoneNumbers[0]?.phone_number_id) : deptFilter;
  const p = phoneNumbers.find((x) => x.phone_number_id === target);
  if (!p) return;
  const label = prompt(t9n('اسم القسم الجديد:'), p.label || '');
  if (!label || !label.trim()) return;
  await api(`/api/phone-numbers/${target}/label`, { body: { label: label.trim() } });
  await loadPhoneNumbers();
  loadConvos();
}
async function loadConvos() {
  const { conversations } = await api('/api/conversations' + (convoFilter === 'archived' ? '?archived=1' : ''));
  lastConversations = conversations;
  notifyNewMessages(conversations);
  renderConvos();
  const totalUnread = conversations.filter((c) => c.status !== 'closed').reduce((sum, c) => sum + (c.unread || 0), 0);
  document.title = totalUnread ? `(${totalUnread}) ${t9n('صندوق الوارد')}` : t9n('صندوق الوارد');
  $('inboxNavBadge').hidden = !totalUnread;
  $('inboxNavBadge').textContent = totalUnread > 99 ? '99+' : totalUnread;
}
function renderConvos() {
  const q = ($('convoSearch').value || '').trim();
  const list = lastConversations.filter((c) => {
    if (convoFilter === 'archived') return true;
    if (convoFilter === 'all' && c.status === 'closed') return false;
    if (convoFilter === 'unread' && !(c.unread && c.status !== 'closed')) return false;
    if (convoFilter === 'mine' && c.assigned_to !== me?.id) return false;
    if (convoFilter === 'unassigned' && (c.assigned_to || c.status === 'closed')) return false;
    if (convoFilter === 'closed' && c.status !== 'closed') return false;
    if (deptFilter !== 'all' && (c.phone_number_id ?? defaultPnId) !== deptFilter) return false;
    if (q && !(c.name || '').includes(q) && !c.wa_id.includes(q) && !(c.last_message || '').includes(q) && !(c.labels || '').includes(q)) return false;
    return true;
  });
  $('convos').innerHTML = '';
  for (const c of list) {
    const div = document.createElement('div');
    const dl = deptLabel(c.phone_number_id);
    div.className = 'convo' + (c.wa_id === currentWaId && (c.phone_number_id ?? defaultPnId) === currentPn ? ' active' : '');
    div.innerHTML = `
      <div class="name"><span>${c.status === 'closed' ? '🔒 ' : ''}${esc(c.name || c.wa_id)}</span>${c.unread ? `<span class="badge">${c.unread}</span>` : ''}</div>
      <div class="preview">${esc(previewText(c.last_message || ''))}</div>${dl ? `<div class="dept-tag">${esc(dl)}</div>` : ''}${(c.labels || '').trim() ? `<div class="convo-lbls">${c.labels.trim().split(/\s+/).filter(Boolean).map((l) => `<span>${esc(l)}</span>`).join('')}</div>` : ''}`;
    div.onclick = () => openConvo(c);
    $('convos').appendChild(div);
  }
  if (!list.length) $('convos').innerHTML = '<div style="padding:16px;color:var(--muted);font-size:13px">' + t9n('لا محادثات مطابقة') + '</div>';
}
document.querySelectorAll('#convoFilters .chip').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('#convoFilters .chip').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  convoFilter = b.dataset.filter;
  loadConvos();
}));
$('convoSearch').oninput = () => renderConvos();

async function openConvo(c) {
  currentWaId = c.wa_id;
  currentPn = c.phone_number_id ?? defaultPnId;
  currentConvo = c;
  clearQuote();
  clearAttach();
  $('chatSearchWrap').hidden = true;
  $('chatSearchIn').value = '';
  filterChatMsgs('');
  renderConvoLabels(c.labels);
  $('empty').hidden = true;
  $('chatHeader').hidden = $('messages').hidden = $('composer').hidden = false;
  document.body.classList.add('chat-open');
  $('chatTitle').textContent = (c.name || c.wa_id) + ' — ' + c.wa_id + (deptLabel(currentPn) ? ' · ' + deptLabel(currentPn) : '');
  $('convBotToggle').checked = Boolean(c.bot_enabled);
  $('convoStatusBtn').textContent = c.status === 'closed' ? t9n('↩️ إعادة فتح المحادثة') : t9n('✔️ إغلاق المحادثة');
  $('archiveBtn').textContent = c.archived ? t9n('📤 إلغاء الأرشفة') : t9n('📥 أرشفة');
  renderAssignArea(c.assigned_name ?? null, c.assigned_to ?? null);
  loadContactPanel(c.wa_id);
  await loadMessages();
  loadConvos();
}

$('chatBackBtn').onclick = () => { document.body.classList.remove('chat-open'); };

$('archiveBtn').onclick = async () => {
  if (!currentWaId) return;
  const isArchived = convoFilter === 'archived' || Boolean(currentConvo?.archived);
  await api(`/api/conversations/${currentWaId}/archive`, { body: { archived: !isArchived, pn: currentPn } });
  document.body.classList.remove('chat-open');
  $('chatHeader').hidden = $('messages').hidden = $('composer').hidden = true;
  $('empty').hidden = false;
  currentWaId = null;
  loadConvos();
};

$('transferBtn').onclick = () => {
  const m = $('transferMenu');
  m.hidden = !m.hidden;
  if (!m.hidden) {
    const others = phoneNumbers.filter((p) => p.phone_number_id !== currentPn);
    if (!others.length) { alert(t9n('لا توجد أقسام أخرى للتحويل')); m.hidden = true; return; }
    $('transferSel').innerHTML = others.map((p) => `<option value="${esc(p.phone_number_id)}">${esc(p.label || p.display_number || p.phone_number_id)}</option>`).join('');
  }
};

$('transferGo').onclick = async () => {
  const to = $('transferSel').value;
  if (!to || !currentWaId) return;
  await api(`/api/conversations/${currentWaId}/transfer`, { body: { from_phone_number_id: currentPn, to_phone_number_id: to } });
  $('transferMenu').hidden = true;
  document.body.classList.remove('chat-open');
  currentWaId = null;
  loadConvos();
  loadMessages && $('empty') && ($('empty').hidden = false);
  $('chatHeader').hidden = $('messages').hidden = $('composer').hidden = true;
};

$('convoStatusBtn').onclick = async () => {
  if (!currentWaId) return;
  const c = lastConversations.find((x) => x.wa_id === currentWaId && (x.phone_number_id ?? defaultPnId) === currentPn);
  const next = c?.status === 'closed' ? 'open' : 'closed';
  await api(`/api/conversations/${currentWaId}/status`, { body: { status: next, pn: currentPn } });
  $('convoStatusBtn').textContent = next === 'closed' ? t9n('↩️ إعادة فتح المحادثة') : t9n('✔️ إغلاق المحادثة');
  loadConvos();
};

$('contactPanelBtn').onclick = () => { $('contactPanel').hidden = !$('contactPanel').hidden; };

async function loadContactPanel(waId) {
  $('cpSaved').hidden = true;
  try {
    const c = await api(`/api/contacts/${waId}?pn=${encodeURIComponent(currentPn||'')}`);
    $('cpName').value = c.name || '';
    $('cpTags').value = c.tags || '';
    $('cpNotes').value = c.notes || '';
    $('cpOptOut').dataset.state = c.opted_out ? '1' : '0';
    $('cpOptOut').textContent = c.opted_out ? t9n('إعادة تفعيل استقبال الحملات') : t9n('إيقاف الحملات عنه (opt-out)');
  } catch {
    $('cpName').value = $('cpTags').value = $('cpNotes').value = '';
  }
  loadTeamNotes();
}

$('cpSave').onclick = async () => {
  if (!currentWaId) return;
  await api(`/api/contacts/${currentWaId}`, { body: { pn:currentPn,
    name: $('cpName').value,
    tags: $('cpTags').value.split(/\s+/).filter(Boolean),
    notes: $('cpNotes').value,
  } });
  $('cpSaved').hidden = false;
  loadConvos();
};

$('cpOptOut').onclick = async () => {
  if (!currentWaId) return;
  const next = $('cpOptOut').dataset.state !== '1';
  await api(`/api/contacts/${currentWaId}/optout`, { body: { opted_out: next, pn:currentPn } });
  loadContactPanel(currentWaId);
};

async function loadTeamNotes() {
  if (!currentWaId) return;
  try {
    const { notes } = await api(`/api/conversations/${currentWaId}/notes?pn=${encodeURIComponent(currentPn||'')}`);
    $('cpTeamNotes').innerHTML = notes.map((n) => `<div class="note"><div>${esc(n.body)}</div><div class="meta">${esc(n.agent_name || '')} · ${fmtTime(n.created_at)}</div></div>`).join('')
      || '<div style="color:var(--muted);font-size:12px">' + t9n('لا ملاحظات بعد') + '</div>';
  } catch {}
}

$('cpNoteAdd').onclick = async () => {
  const body = $('cpNoteInput').value.trim();
  if (!body || !currentWaId) return;
  $('cpNoteInput').value = '';
  await api(`/api/conversations/${currentWaId}/notes`, { body: { body, pn:currentPn } });
  loadTeamNotes();
};

async function loadCannedPicker() {
  try {
    const { canned } = await api('/api/canned');
    $('cannedPick').innerHTML = '<option value="">' + t9n('⚡ رد جاهز') + '</option>' + canned.map((c) => `<option value="${c.id}">${esc(c.title)}</option>`).join('');
  } catch {}
}
$('cannedPick').onchange = async () => {
  const id = $('cannedPick').value;
  $('cannedPick').value = '';
  if (!id) return;
  const { canned } = await api('/api/canned');
  const c = canned.find((x) => String(x.id) === String(id));
  if (c) { $('replyInput').value = c.body; $('replyInput').focus(); }
};

$('convBotToggle').onchange = async (e) => {
  if (!currentWaId) return;
  await api(`/api/conversations/${currentWaId}/bot`, { body: { enabled: e.target.checked, pn: currentPn } });
};

async function loadMessages() {
  if (!currentWaId) return;
  const { messages } = await api(`/api/conversations/${currentWaId}/messages?pn=${encodeURIComponent(currentPn ?? '')}`);
  $('messages').innerHTML = '';
  let lastDay = '';
  for (const m of messages) {
    const day = new Date(m.created_at).toDateString();
    if (day !== lastDay) {
      lastDay = day;
      const sep = document.createElement('div');
      sep.className = 'day-sep';
      sep.innerHTML = `<span>${dayLabel(m.created_at)}</span>`;
      $('messages').appendChild(sep);
    }
    const div = document.createElement('div');
    div.className = `msg ${m.direction}`;
    div.dataset.mid = m.id;
    let mediaHtml = '';
    if (m.quoted_body != null || m.quoted_type) {
      const who = m.quoted_direction === 'outbound' ? (m.quoted_sender || t9n('أنت')) : ($('chatTitle').textContent.split(' — ')[0] || '');
      const qtext = m.quoted_body ? m.quoted_body : msgLabel(m.quoted_type);
      mediaHtml += `<div class="quoted" data-qid="${esc(m.quoted_wa_id)}"><div class="qwho">${esc(who)}</div><div class="qbody">${esc(qtext).slice(0, 90)}</div></div>`;
    }
    if (m.media_id) {
      const url = `/api/media/${m.id}`;
      if (m.type === 'image' || m.type === 'sticker') mediaHtml = `<a href="${url}" target="_blank"><img src="${url}" style="max-width:240px;border-radius:6px;display:block" loading="lazy" /></a>`;
      else if (m.type === 'video') mediaHtml = `<video src="${url}" controls style="max-width:240px;border-radius:6px"></video>`;
      else if (m.type === 'audio' || m.type === 'voice') mediaHtml = `<audio src="${url}" controls></audio>`;
      else mediaHtml = `<a href="${url}" target="_blank" style="color:var(--info)">📎 ${esc(m.filename || t9n('مستند مرفق'))}</a>`;
    } else if (m.type !== 'text' && m.type !== 'interactive') {
      mediaHtml = `<span style="color:var(--muted)">[${esc(m.type)}]</span> `;
    }
    div.innerHTML = `${mediaHtml}${m.body ? `<div>${linkify(m.body)}</div>` : ''}<div class="meta">${m.bot ? '<span class="bot-tag">' + t9n('🤖 بوت') + '</span> ' : ''}${m.sender ? `<span style="color:var(--purple)">${esc(m.sender)}</span> ` : ''}${fmtTime(m.created_at)}${statusMark(m)}</div>`;
    const rb = document.createElement('button');
    rb.className = 'msg-reply';
    rb.textContent = '↩';
    rb.title = t9n('رد عليها');
    rb.onclick = () => setQuote(m);
    div.appendChild(rb);
    $('messages').appendChild(div);
  }
  $('messages').scrollTop = $('messages').scrollHeight;
  updateWindowChip(messages);
}

// مؤشر نافذة الـ 24 ساعة: رد حر مسموح لو آخر رسالة من العميل خلال 24 ساعة
function updateWindowChip(messages) {
  const chip = $('windowChip');
  if (!chip) return;
  const inbound = (messages || []).filter((m) => m.direction === 'inbound');
  if (!inbound.length) {
    chip.hidden = false;
    chip.className = 'window-chip closed';
    chip.textContent = t9n('⚠ انتهت نافذة الـ 24 ساعة — يلزم قالب معتمد');
    chip.title = t9n('⚠ انتهت نافذة الـ 24 ساعة — يلزم قالب معتمد');
    return;
  }
  const last = Math.max(...inbound.map((m) => m.created_at));
  const expiry = last + 24 * 3600 * 1000;
  const lastStr = t9n('آخر رسالة من العميل: ') + new Date(last).toLocaleString('ar-SA');
  if (Date.now() < expiry) {
    chip.hidden = false;
    chip.className = 'window-chip open';
    chip.textContent = t9n('🕐 رد حر متاح');
    chip.title = lastStr;
  } else {
    chip.hidden = false;
    chip.className = 'window-chip closed';
    chip.textContent = t9n('⚠ انتهت نافذة الـ 24 ساعة — يلزم قالب معتمد');
    chip.title = lastStr;
  }
}

// مرفقات صندوق الرد: رفع صورة/ملف من الجهاز أو إرسال رابط ميديا مباشر — زي واتساب
let pendingAttach = null; // { kind:'file', file, mediaType, thumbUrl } | { kind:'link', url }
const inferMediaType = (v) => {
  const x = String(v || '').toLowerCase();
  if (/^image\//.test(x) || /\.(jpe?g|png|gif|webp)(\?|$)/.test(x)) return 'image';
  if (/^video\//.test(x) || /\.(mp4|mov|3gp)(\?|$)/.test(x)) return 'video';
  if (/^audio\//.test(x) || /\.(mp3|ogg|wav|m4a|aac)(\?|$)/.test(x)) return 'audio';
  return 'document';
};
function clearAttach() {
  if (pendingAttach?.thumbUrl) URL.revokeObjectURL(pendingAttach.thumbUrl);
  pendingAttach = null;
  $('attachBar').hidden = true;
  $('attachBar').innerHTML = '';
  $('attachFile').value = '';
}
function renderAttachBar() {
  const bar = $('attachBar');
  if (!pendingAttach) { bar.hidden = true; return; }
  bar.hidden = false;
  if (pendingAttach.kind === 'file') {
    const f = pendingAttach.file;
    const kb = Math.max(1, Math.round(f.size / 1024));
    bar.innerHTML = `<div class="attach-chip">${pendingAttach.thumbUrl ? `<img src="${pendingAttach.thumbUrl}" />` : '<span style="font-size:22px">📄</span>'}<span>${esc(f.name)} <span style="color:var(--muted)">(${kb} KB · ${t9n('نوع الميديا')}: ${MEDIA_LABELS()[pendingAttach.mediaType]})</span></span><button type="button" class="attach-x" id="attachX">✕</button></div>`;
    $('attachX').onclick = clearAttach;
  } else {
    bar.innerHTML = `<span>🔗</span><input id="attachLinkInput" dir="ltr" placeholder="${t9n('الصق رابط الميديا (https://...)')}" /><button type="button" class="attach-x" id="attachX">✕</button>`;
    const inp = $('attachLinkInput');
    inp.value = pendingAttach.url;
    inp.oninput = () => { pendingAttach.url = inp.value; };
    inp.onkeydown = (e2) => { if (e2.key === 'Enter') { e2.preventDefault(); $('composer').requestSubmit(); } };
    $('attachX').onclick = clearAttach;
    inp.focus();
  }
}
$('attachBtn').onclick = () => { $('attachMenu').hidden = !$('attachMenu').hidden; };
$('attachDevice').onclick = () => { $('attachMenu').hidden = true; $('attachFile').click(); };
$('attachLinkBtn').onclick = () => { $('attachMenu').hidden = true; pendingAttach = { kind: 'link', url: '' }; renderAttachBar(); };
$('attachFile').onchange = () => {
  const f = $('attachFile').files[0];
  if (!f) return;
  if (f.size > 16 * 1024 * 1024) { alert(t9n('الملف أكبر من 16MB')); $('attachFile').value = ''; return; }
  if (pendingAttach?.thumbUrl) URL.revokeObjectURL(pendingAttach.thumbUrl);
  pendingAttach = { kind: 'file', file: f, mediaType: inferMediaType(f.type || f.name), thumbUrl: /^image\//.test(f.type) ? URL.createObjectURL(f) : null };
  renderAttachBar();
};
document.addEventListener('click', (e2) => {
  if (!$('attachMenu').hidden && !e2.target.closest('#attachMenu') && e2.target !== $('attachBtn')) $('attachMenu').hidden = true;
});

// اقتباس رسالة والرد عليها (زي السحب في واتساب)
let pendingQuote = null;
function setQuote(m) {
  pendingQuote = m;
  const who = m.direction === 'outbound' ? (m.sender || t9n('أنت')) : ($('chatTitle').textContent.split(' — ')[0] || '');
  const qtext = m.body ? m.body : msgLabel(m.type);
  $('quoteBar').innerHTML = `<div class="qbox"><div class="qwho" style="font-weight:700;font-size:12px;color:var(--navy-3)">${esc(who)}</div><div style="color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(qtext).slice(0, 120)}</div></div><button type="button" class="attach-x" id="quoteX">✕</button>`;
  $('quoteBar').hidden = false;
  $('quoteX').onclick = clearQuote;
  $('replyInput').focus();
}
function clearQuote() { pendingQuote = null; $('quoteBar').hidden = true; $('quoteBar').innerHTML = ''; }

// وسوم المحادثة
let currentConvo = null;
function renderConvoLabels(labelsStr) {
  const lbls = String(labelsStr || '').trim().split(/\s+/).filter(Boolean);
  $('convoLabels').innerHTML = lbls.map((l) => `<span>${esc(l)}</span>`).join('');
}
$('labelsBtn').onclick = () => {
  $('labelsMenu').hidden = !$('labelsMenu').hidden;
  if (!$('labelsMenu').hidden) { $('labelsIn').value = currentConvo?.labels || ''; $('labelsIn').focus(); }
};
$('labelsSave').onclick = async () => {
  const labels = $('labelsIn').value.trim();
  try {
    await api(`/api/conversations/${currentWaId}/labels`, { body: { labels, pn: currentPn } });
    if (currentConvo) currentConvo.labels = labels;
    renderConvoLabels(labels);
    $('labelsMenu').hidden = true;
    loadConvos();
  } catch (err) { alert(err.message); }
};
document.addEventListener('click', (e2) => {
  if (!$('labelsMenu').hidden && !e2.target.closest('#labelsMenu') && e2.target !== $('labelsBtn')) $('labelsMenu').hidden = true;
});

// بحث داخل المحادثة المفتوحة
$('chatSearchBtn').onclick = () => {
  const w = $('chatSearchWrap');
  w.hidden = !w.hidden;
  if (w.hidden) { $('chatSearchIn').value = ''; filterChatMsgs(''); }
  else $('chatSearchIn').focus();
};
$('chatSearchIn').oninput = () => filterChatMsgs($('chatSearchIn').value.trim());
function filterChatMsgs(q) {
  let shown = 0, total = 0;
  document.querySelectorAll('#messages .msg').forEach((d) => {
    total++;
    const hit = !q || d.textContent.includes(q);
    d.style.display = hit ? '' : 'none';
    if (hit) shown++;
  });
  document.querySelectorAll('#messages .day-sep').forEach((d) => { d.style.display = q ? 'none' : ''; });
  $('chatSearchCount').textContent = q ? `${shown} / ${total}` : '';
}

// تسجيل رسالة صوتية من صندوق الرد
let mediaRec = null, recChunks = [], recStart = 0, recTimerInt = null, recStream = null;
const recFmt = (ms) => { const t = Math.floor(ms / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function stopRecTracks() { recStream?.getTracks().forEach((tr) => tr.stop()); recStream = null; clearInterval(recTimerInt); }
$('micBtn').onclick = async () => {
  if (mediaRec) return;
  try {
    recStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch { alert(t9n('الميكروفون غير متاح — اسمح بالوصول من إعدادات المتصفح')); return; }
  const mime = MediaRecorder.isTypeSupported('audio/ogg;codecs=opus') ? 'audio/ogg;codecs=opus' : (MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '');
  mediaRec = new MediaRecorder(recStream, mime ? { mimeType: mime } : undefined);
  recChunks = [];
  recStart = Date.now();
  mediaRec.ondataavailable = (e2) => { if (e2.data.size) recChunks.push(e2.data); };
  mediaRec.start(250);
  $('recBar').hidden = false;
  $('recTime').textContent = '0:00';
  recTimerInt = setInterval(() => { $('recTime').textContent = recFmt(Date.now() - recStart); }, 500);
};
$('recCancel').onclick = () => {
  mediaRec?.stop();
  mediaRec = null;
  recChunks = [];
  stopRecTracks();
  $('recBar').hidden = true;
};
$('recSend').onclick = () => {
  if (!mediaRec) return;
  mediaRec.onstop = async () => {
    const blob = new Blob(recChunks, { type: mediaRec.mimeType || 'audio/ogg' });
    mediaRec = null;
    recChunks = [];
    stopRecTracks();
    $('recBar').hidden = true;
    if (blob.size < 500) return;
    const sendBtn = $('sendBtn');
    sendBtn.disabled = true;
    sendBtn.textContent = t9n('جارٍ الإرسال...');
    try {
      const ext = blob.type.includes('ogg') ? 'ogg' : 'webm';
      const up = await fetch(`/api/upload?mime=${encodeURIComponent(blob.type)}&filename=${encodeURIComponent('voice.' + ext)}&pn=${encodeURIComponent(currentPn ?? '')}`, { method: 'POST', body: blob });
      const upData = await up.json().catch(() => ({}));
      if (!up.ok) throw new Error(upData.error || ('HTTP ' + up.status));
      await api(`/api/conversations/${currentWaId}/reply`, { body: { body: '', media_id: upData.media_id, media_type: 'audio', media_url: '', quoted_id: pendingQuote?.id ?? '', phone_number_id: currentPn } });
      clearQuote();
    } catch (err) { alert(t9n('فشل الإرسال: ') + err.message); }
    sendBtn.disabled = false;
    sendBtn.textContent = t9n('إرسال');
    await loadMessages();
    loadConvos();
  };
  mediaRec.stop();
};

$('composer').onsubmit = async (e) => {
  e.preventDefault();
  const body = $('replyInput').value.trim();
  if (!currentWaId || (!body && !pendingAttach)) return;
  if (pendingAttach?.kind === 'link') {
    pendingAttach.url = pendingAttach.url.trim();
    if (!/^https:\/\//.test(pendingAttach.url)) { alert(t9n('الرابط لازم يبدأ بـ https://')); return; }
  }
  const sendBtn = $('sendBtn');
  sendBtn.disabled = true;
  sendBtn.textContent = t9n('جارٍ الإرسال...');
  try {
    const payload = { body, media_url: '', media_type: '', media_id: '', quoted_id: pendingQuote?.id ?? '', phone_number_id: currentPn };
    if (pendingAttach?.kind === 'file') {
      const f = pendingAttach.file;
      const up = await fetch(`/api/upload?mime=${encodeURIComponent(f.type || 'application/octet-stream')}&filename=${encodeURIComponent(f.name)}&pn=${encodeURIComponent(currentPn ?? '')}`, { method: 'POST', body: f });
      const upData = await up.json().catch(() => ({}));
      if (!up.ok) throw new Error(upData.error || ('HTTP ' + up.status));
      payload.media_id = upData.media_id;
      payload.media_type = pendingAttach.mediaType;
    } else if (pendingAttach?.kind === 'link') {
      payload.media_url = pendingAttach.url;
      payload.media_type = inferMediaType(pendingAttach.url);
    }
    await api(`/api/conversations/${currentWaId}/reply`, { body: payload });
    $('replyInput').value = '';
    clearAttach();
    clearQuote();
  } catch (err) { alert(t9n('فشل الإرسال: ') + err.message); }
  sendBtn.disabled = false;
  sendBtn.textContent = t9n('إرسال');
  await loadMessages();
  loadConvos();
};

// ===== القوالب =====
async function loadTemplates() {
  $('tplErr').style.display = 'none';
  try {
    const { templates } = await api('/api/templates');
    const tb = document.querySelector('#tplTable tbody');
    tb.innerHTML = '';
    for (const t of templates) {
      const bodyText = (t.components ?? []).find((c) => c.type === 'BODY')?.text ?? '';
      const tr = document.createElement('tr');
      tr.innerHTML = `<td dir="ltr">${esc(t.name)}</td><td>${esc(t.category)}</td><td style="font-size:12px;max-width:260px;white-space:pre-wrap">${esc(bodyText).slice(0, 120)}</td><td><span class="pill ${esc(t.status)}">${esc(statusLabel(t.status))}</span></td><td style="white-space:nowrap"><button class="btn secondary" style="padding:2px 10px;font-size:12px" onclick="testTemplate(${esc(JSON.stringify(t.name))}, ${esc(JSON.stringify(t.language))})">${t9n('تجربة')}</button> <button class="btn secondary" style="padding:2px 10px;font-size:12px" onclick="delTemplate(${esc(JSON.stringify(t.name))})">${t9n('حذف')}</button></td>`;
      tb.appendChild(tr);
    }
    if (!templates.length) tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted)">' + t9n('لا توجد قوالب بعد') + '</td></tr>';
  } catch (err) {
    $('tplErr').textContent = err.message;
    $('tplErr').style.display = 'block';
  }
}

$('tplHeaderType').onchange = () => { $('tplHeaderTextWrap').hidden = $('tplHeaderType').value !== 'TEXT'; };
$('tplCreate').onclick = async () => {
  $('tplErr').style.display = 'none';
  try {
    const btnRows = [...document.querySelectorAll('#tplButtons > div')];
    const buttons = btnRows.map((row) => ({
      type: row.querySelector('.tplBtnType').value,
      text: row.querySelector('.tplBtnText').value.trim(),
      url: row.querySelector('.tplBtnValue').value.trim(),
      phone: row.querySelector('.tplBtnValue').value.trim(),
    })).filter((b) => b.type && b.text);
    await api('/api/templates', { body: {
      name: $('tplName').value.trim(),
      category: $('tplCategory').value,
      language: $('tplLanguage').value,
      body: $('tplBody').value,
      body_examples: $('tplExamples').value.split('|').map((v) => v.trim()).filter(Boolean),
      header_type: $('tplHeaderType').value,
      header_text: $('tplHeaderText').value.trim(),
      footer: $('tplFooter').value.trim(),
      buttons,
    } });
    $('tplName').value = $('tplBody').value = $('tplExamples').value = $('tplHeaderText').value = $('tplFooter').value = '';
    loadTemplates();
    alert('تم تقديم القالب لمراجعة ميتا');
  } catch (err) {
    $('tplErr').textContent = err.message;
    $('tplErr').style.display = 'block';
  }
};

async function delTemplate(name) {
  if (!confirm(`${t9n('حذف القالب')} ${name} ${t9n('نهائيًا من حساب واتساب؟')}`)) return;
  await api(`/api/templates/${encodeURIComponent(name)}`, { method: 'DELETE' });
  loadTemplates();
}
window.delTemplate = delTemplate;

async function testTemplate(name, lang) {
  const to = prompt(`${t9n('إرسال القالب')} ${name} ${t9n('تجريبيًا إلى رقم (بالصيغة الدولية بدون +):')}`, '966');
  if (!to) return;
  try {
    await api('/api/templates/test', { body: { to, template_name: name, language_code: lang || 'ar' } });
    alert(t9n('تم الإرسال ✓'));
  } catch (err) { alert(t9n('فشل الإرسال: ') + err.message); }
}
window.testTemplate = testTemplate;

// ===== الحملات =====
let approvedTpls = [];
async function loadApprovedTemplates() {
  try {
    const { templates } = await api('/api/templates');
    approvedTpls = templates.filter((t) => t.status === 'APPROVED');
    const sel = $('campTemplate');
    sel.innerHTML = '';
    if (!approvedTpls.length) sel.innerHTML = '<option value="">' + t9n('لا توجد قوالب معتمدة بعد') + '</option>';
    for (const t of approvedTpls) sel.innerHTML += `<option value="${esc(t.name)}" data-lang="${esc(t.language)}">${esc(t.name)} (${esc(t.language)})</option>`;
    renderCampTplPreview();
  } catch {}
}
function renderCampTplPreview() {
  const t = approvedTpls.find((x) => x.name === $('campTemplate').value);
  const prev = $('campTplPreview');
  const vars = $('campVars');
  vars.innerHTML = '';
  if (!t) { prev.style.display = 'none'; return; }
  const bodyText = (t.components ?? []).find((c) => c.type === 'BODY')?.text ?? '';
  prev.textContent = bodyText;
  prev.style.display = bodyText ? 'block' : 'none';
  const count = (bodyText.match(/\{\{\d+\}\}/g) ?? []).length;
  if (count > 0) {
    vars.innerHTML = '<label>' + t9n('قيم المتغيرات بالترتيب (تُرسل واحدة لكل رقم)') + '</label>' +
      Array.from({ length: count }, (_, i) => `<input class="campVar" placeholder="${t9n('قيمة')} {{${i + 1}}}" style="margin-bottom:6px" />`).join('');
  }
}
$('campTemplate').onchange = renderCampTplPreview;

let campFilter = 'all';
async function loadCampaigns() {
  if (!$('campNumber').dataset.filled && phoneNumbers.length) {
    $('campNumber').dataset.filled = '1';
    $('campNumber').innerHTML = '<option value="">' + t9n('الافتراضي') + '</option>' + phoneNumbers.map((p) => `<option value="${esc(p.phone_number_id)}">${esc(p.label || p.display_number || p.phone_number_id)}</option>`).join('');
  }
  const { campaigns } = await api('/api/campaigns');
  const list = campaigns.filter((c) => campFilter === 'all' || c.status === campFilter);
  const tb = document.querySelector('#campTable tbody');
  tb.innerHTML = '';
  for (const c of list) {
    const eng = c.sent ? Math.round((c.read / c.sent) * 100) + '%' : '—';
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${esc(c.name)}${c.phone_number_id ? ` <span style="font-size:11px;color:var(--muted)">· ${esc(deptLabel(c.phone_number_id) || c.phone_number_id)}</span>` : ''}</td><td dir="ltr">${esc(c.template_name)}</td><td>${c.total}</td><td>${c.sent}</td><td>${c.failed}</td><td class="eng">${eng}</td><td><span class="pill ${esc(c.status)}">${esc(statusLabel(c.status))}</span></td><td style="font-size:12px">${c.scheduled_at ? fmtTime(c.scheduled_at) : '—'}</td><td><button class="btn secondary" style="padding:4px 12px;font-size:12px" onclick="showCampaign(${c.id}, '')">${t9n('التفاصيل')}</button></td>`;
    tb.appendChild(tr);
  }
  if (!list.length) tb.innerHTML = '<tr><td colspan="9" style="color:var(--muted)">' + t9n('لا توجد حملات بعد') + '</td></tr>';
}
document.querySelectorAll('#campFilters .chip').forEach((b) => (b.onclick = () => {
  document.querySelectorAll('#campFilters .chip').forEach((x) => x.classList.remove('active'));
  b.classList.add('active');
  campFilter = b.dataset.cf;
  loadCampaigns();
}));

async function showCampaign(id, name) {
  const { recipients, campaign } = await api(`/api/campaigns/${id}`);
  $('campDetail').hidden = false;
  $('campExport').href = `/api/export/campaigns/${id}.csv`;
  $('campDetailTitle').textContent = t9n('مستلمو حملة') + ': ' + (campaign?.name || name);
  const tb = document.querySelector('#campRecTable tbody');
  tb.innerHTML = '';
  for (const r of recipients) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td dir="ltr">${esc(r.wa_id)}</td><td><span class="pill ${esc(r.status)}">${esc(statusLabel(r.status))}</span></td><td style="font-size:12px;color:var(--muted)">${esc(r.error || '')}</td>`;
    tb.appendChild(tr);
  }
}
window.showCampaign = showCampaign;

let currentCampaignId = null;
let currentCampaignName = '';
const origShowCampaign = showCampaign;
showCampaign = async (id, name) => { currentCampaignId = id; currentCampaignName = name; await origShowCampaign(id, name); };
window.showCampaign = showCampaign;

$('campRetry').onclick = async () => {
  if (!currentCampaignId) return;
  try {
    const r = await api(`/api/campaigns/${currentCampaignId}/retry-failed`, { body: {} });
    alert(r.count ? `${t9n('أُعيد إرسال')} ${r.count} ${t9n('رسالة فاشلة')}` : t9n('لا توجد رسائل فاشلة'));
    showCampaign(currentCampaignId, currentCampaignName);
    loadCampaigns();
  } catch (err) { alert(err.message); }
};

$('conFile').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  if (/\.xlsx?$/i.test(f.name)) {
    try {
      if (!window.XLSX) await new Promise((res2, rej) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js';
        sc.onload = res2;
        sc.onerror = rej;
        document.head.appendChild(sc);
      });
      const wb = XLSX.read(await f.arrayBuffer());
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]]);
      $('conImport').value = csv;
    } catch { alert(t9n('تعذر قراءة ملف الإكسل — احفظه كـ CSV وجرب تاني')); }
  } else {
    $('conImport').value = await f.text();
  }
  e.target.value = '';
};

function exportContacts() { window.open('/api/contacts-export', '_blank'); }
window.exportContacts = exportContacts;

$('campCreate').onclick = async () => {
  $('campErr').style.display = 'none';
  const sel = $('campTemplate');
  const schedVal = $('campSchedule').value;
  const scheduled_at = schedVal ? new Date(schedVal).getTime() : null;
  try {
    const bodyParams = [...document.querySelectorAll('.campVar')].map((i) => i.value.trim() || ' ');
    const r = await api('/api/campaigns', { body: { name: $('campName').value.trim(), template_name: sel.value, language_code: sel.selectedOptions[0]?.dataset.lang || 'ar', numbers: $('campNumbers').value, tag: $('campTag').value.trim(), scheduled_at, header_link: $('campHeaderLink').value.trim(), header_type: $('campHeaderType').value, body_params: bodyParams } });
    if (!scheduled_at) await api(`/api/campaigns/${r.id}/start`, { body: {} });
    $('campName').value = $('campNumbers').value = $('campTag').value = $('campHeaderLink').value = '';
    $('campSchedule').value = '';
    loadCampaigns();
    setTimeout(loadCampaigns, 5000);
    alert(scheduled_at ? `${t9n('اتجدولت الحملة لـ')} ${r.total} ${t9n('رقم')}` : `${t9n('بدأت الحملة لـ')} ${r.total} ${t9n('رقم')}`);
  } catch (err) {
    $('campErr').textContent = err.message;
    $('campErr').style.display = 'block';
  }
};

// ===== جهات الاتصال =====
async function loadContacts() {
  const { contacts } = await api('/api/contacts');
  const tb = document.querySelector('#conTable tbody');
  tb.innerHTML = '';
  for (const c of contacts) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td dir="ltr">${esc(c.phone)}</td><td>${esc(c.name || '—')}</td><td>${esc(c.tags || '—')}</td><td><input type="checkbox" ${c.opted_out ? '' : 'checked'} onchange="toggleOptOut(${esc(JSON.stringify(c.phone))}, !this.checked)" /></td><td><button class="btn danger" style="padding:4px 12px;font-size:12px" onclick="delContact(${esc(JSON.stringify(c.phone))})">${t9n('حذف')}</button></td>`;
    tb.appendChild(tr);
  }
  if (!contacts.length) tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted)">' + t9n('لا توجد جهات اتصال بعد') + '</td></tr>';
}

$('conImportBtn').onclick = async () => {
  $('conErr').style.display = 'none';
  try {
    const r = await api('/api/contacts/import', { body: { text: $('conImport').value } });
    $('conImport').value = '';
    loadContacts();
    alert(`${t9n('تم استيراد/تحديث')} ${r.count} ${t9n('جهة اتصال')}`);
  } catch (err) {
    $('conErr').textContent = err.message;
    $('conErr').style.display = 'block';
  }
};

async function toggleOptOut(phone, optedOut) {
  await api(`/api/contacts/${phone}/optout`, { body: { opted_out: optedOut } });
}
window.toggleOptOut = toggleOptOut;

async function delContact(phone) {
  await api(`/api/contacts/${phone}`, { method: 'DELETE' });
  loadContacts();
}
window.delContact = delContact;

// ===== البوت =====
async function loadBot() {
  const { enabled, rules } = await api('/api/bot');
  $('botGlobal').checked = enabled;
  const tb = document.querySelector('#rulesTable tbody');
  tb.innerHTML = '';
  for (const r of rules) {
    const tr = document.createElement('tr');
    const opts = r.options ? (typeof r.options === 'string' ? JSON.parse(r.options) : r.options) : null;
    const typeLabel = r.type === 'menu' ? t9n('📋 قائمة') : r.type === 'handoff' ? t9n('📞 تحويل') : t9n('💬 رد');
    tr.innerHTML = `<td>${typeLabel}</td><td>${esc(r.keyword)}</td><td>${esc(r.response)}${opts ? '<br><span style="color:var(--muted);font-size:12px">' + opts.map((o) => esc(o.key) + ') ' + esc(o.label)).join(' — ') + '</span>' : ''}</td><td style="font-size:12px">${r.dept_label ? esc(r.dept_label) : t9n('القسم الافتراضي فقط')}</td><td><button class="btn danger" style="padding:4px 12px;font-size:12px" onclick="delRule(${r.id})">${t9n('حذف')}</button></td>`;
    tb.appendChild(tr);
  }
  if (!rules.length) tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted)">' + t9n('لا توجد قواعد بعد') + '</td></tr>';
  if (!$('ruleDept').dataset.filled) {
    $('ruleDept').dataset.filled = '1';
    loadPhoneNumbers().then(() => {
      $('ruleDept').innerHTML = '<option value="">' + (me?.role==='admin'?t9n('القسم الافتراضي فقط'):t9n('قسم الموظف')) + '</option>' + phoneNumbers.map((p) => `<option value="${esc(p.phone_number_id)}">${esc(p.label || p.display_number || p.phone_number_id)}</option>`).join('');
    });
  }
  loadAfterHours();
  loadDepartmentAccess();
}

$('ruleType').onchange = (e) => {
  const menu = e.target.value === 'menu';
  $('menuOptions').hidden = !menu;
  $('ruleResponseLabel').textContent = menu ? t9n('نص يظهر فوق الخيارات') : t9n('يرد بـ');
};

async function loadAfterHours() {
  const ah = await api('/api/bot/after-hours');
  $('ahEnabled').checked = ah.enabled;
  $('ahStart').value = ah.work_start;
  $('ahEnd').value = ah.work_end;
  $('ahDays').value = ah.work_days;
  $('ahMessage').value = ah.message;
}

$('ahSave').onclick = async () => {
  await api('/api/bot/after-hours', { body: { enabled: $('ahEnabled').checked, work_start: $('ahStart').value.trim(), work_end: $('ahEnd').value.trim(), work_days: $('ahDays').value.trim(), message: $('ahMessage').value } });
  alert(t9n('تم حفظ إعدادات خارج الدوام'));
};

$('botGlobal').onchange = async (e) => { await api('/api/bot/toggle', { body: { enabled: e.target.checked } }); };

$('ruleAdd').onclick = async () => {
  $('botErr').style.display = 'none';
  const type = $('ruleType').value;
  let options = null;
  if (type === 'menu') {
    options = [];
    for (const line of $('ruleOptions').value.split('\n')) {
      if (!line.trim()) continue;
      const parts = line.split('|').map((p) => p.trim());
      options.push({ key: parts[0], label: parts[1] ?? '', reply: parts.slice(2).join(' | ') });
    }
  }
  try {
    await api('/api/bot/rules', { body: { keyword: $('ruleKeyword').value, response: $('ruleResponse').value, type, options, phone_number_id: $('ruleDept').value || null } });
    $('ruleKeyword').value = $('ruleResponse').value = $('ruleOptions').value = '';
    loadBot();
  } catch (err) {
    $('botErr').textContent = err.message;
    $('botErr').style.display = 'block';
  }
};

// ===== التقارير =====
async function loadReports() {
  const r = await api('/api/reports/summary');
  const card = (t, v) => `<div class="card"><h3>${t}</h3><div class="stat-num">${v ?? 0}</div></div>`;
  $('repCards').innerHTML =
    card(t9n('رسائل واردة'), r.totals.inbound) + card(t9n('رسائل صادرة'), r.totals.outbound) +
    card(t9n('ردود البوت'), r.totals.bot_replies) + card(t9n('جهات الاتصال'), r.contacts.total) +
    card(t9n('ألغوا الاشتراك'), r.contacts.opted_out) + card(t9n('حملات'), r.campaigns.total) +
    card(t9n('رسائل حملات ناجحة'), r.recipients.sent) + card(t9n('فاشلة'), r.recipients.failed);
  const tb = document.querySelector('#repTable tbody');
  tb.innerHTML = '';
  for (const d of r.perDay) tb.innerHTML += `<tr><td dir="ltr">${d.day}</td><td>${d.inbound}</td><td>${d.outbound}</td></tr>`;
  if (!r.perDay.length) tb.innerHTML = '<tr><td colspan="3" style="color:var(--muted)">' + t9n('لا رسائل بعد') + '</td></tr>';
  const tp = document.querySelector('#repTop tbody');
  tp.innerHTML = '';
  for (const c of r.topConversations) tp.innerHTML += `<tr><td dir="ltr">${esc(c.wa_id)}</td><td>${c.messages}</td></tr>`;
  if (!r.topConversations.length) tp.innerHTML = '<tr><td colspan="2" style="color:var(--muted)">—</td></tr>';
  loadWebhookCard();
}

async function loadWebhookCard() {
  try {
    const w = await api('/api/webhook-events');
    $('whStatus').innerHTML = w.last_inbound_at
      ? `<span style="color:var(--ok)">${t9n('✓ الـ Webhook يستلم — آخر رسالة واردة: ')}${fmtTime(w.last_inbound_at)}</span>`
      : `<span style="color:var(--warn)">${t9n('⚠ لم تصل أي رسالة عبر الـ Webhook بعد. تأكد من ربط Callback URL في لوحة ميتا.')}</span>`;
    const tb = document.querySelector('#whEvents tbody');
    tb.innerHTML = w.events.map((e) => `<tr><td dir="ltr" style="white-space:nowrap">${fmtTime(e.created_at)}</td><td>${e.kind === 'message' ? t9n('رسالة') : t9n('حالة')}</td><td dir="ltr" style="font-size:12px">${esc(e.summary || '')}</td></tr>`).join('')
      || '<tr><td colspan="3" style="color:var(--muted)">' + t9n('لا أحداث بعد') + '</td></tr>';
  } catch {}
}
window.loadWebhookCard = loadWebhookCard;
window.loadReports = loadReports;

// ===== مفاتيح API =====
async function loadKeys() {
  try {
    const { keys } = await api('/api/keys');
    const ks=$('keyScope'), prev=ks.value;ks.innerHTML='<option value="">اختر قسمًا</option>'+phoneNumbers.map(p=>`<option value="${esc(p.phone_number_id)}">${esc(p.label||p.phone_number_id)}</option>`).join('')+'<option value="__all__">كل الأقسام - للمدير فقط</option>';ks.value=prev;
    const tb = document.querySelector('#keyTable tbody');
    tb.innerHTML = '';
    for (const k of keys) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${esc(k.label)}<br><small>${k.phone_number_id?esc(deptLabel(k.phone_number_id)||k.phone_number_id):'كل الأقسام - للمدير فقط'}</small></td><td style="font-size:12px">${fmtTime(k.created_at)}</td><td style="font-size:12px">${k.last_used_at ? fmtTime(k.last_used_at) : t9n('لم يستخدم')}</td><td><button class="btn danger" style="padding:4px 12px;font-size:12px" onclick="delKey(${k.id})">${t9n('حذف')}</button></td>`;
      tb.appendChild(tr);
    }
    if (!keys.length) tb.innerHTML = '<tr><td colspan="4" style="color:var(--muted)">' + t9n('لا مفاتيح بعد') + '</td></tr>';
  } catch {}
}
window.loadKeys = loadKeys;

$('keyCreate').onclick = async () => {
  $('keyErr').style.display = 'none';
  try {
    const scope=$('keyScope').value;if(!scope)throw new Error('اختر نطاق المفتاح');
    const r = await api('/api/keys', { body: { label: $('keyLabel').value.trim(),phone_number_id:scope==='__all__'?null:scope,all_departments:scope==='__all__' } });
    $('keyResult').textContent = t9n('المفتاح (يظهر مرة واحدة): ') + r.key;
    $('keyLabel').value = '';
    loadKeys();
  } catch (err) {
    $('keyErr').textContent = err.message;
    $('keyErr').style.display = 'block';
  }
};

async function delKey(id) { await api(`/api/keys/${id}`, { method: 'DELETE' }); loadKeys(); }
window.delKey = delKey;

async function delRule(id) { await api(`/api/bot/rules/${id}`, { method: 'DELETE' }); loadBot(); }

async function loadCanned() {
  const { canned } = await api('/api/canned');
  const tb = document.querySelector('#cnTable tbody');
  tb.innerHTML = canned.map((c) => `<tr><td>${esc(c.title)}</td><td>${esc(c.body)}</td><td><button class="btn secondary" style="padding:2px 10px;font-size:12px" onclick="delCanned(${c.id})">${t9n('حذف')}</button></td></tr>`).join('')
    || '<tr><td colspan="3" style="color:var(--muted)">' + t9n('لا ردود جاهزة بعد') + '</td></tr>';
}
$('cnAdd').onclick = async () => {
  const title = $('cnTitle').value.trim();
  const body = $('cnBody').value.trim();
  if (!title || !body) return alert(t9n('العنوان والنص مطلوبان'));
  await api('/api/canned', { body: { title, body } });
  $('cnTitle').value = $('cnBody').value = '';
  loadCanned();
  loadCannedPicker();
};
async function delCanned(id) { await api(`/api/canned/${id}`, { method: 'DELETE' }); loadCanned(); loadCannedPicker(); }
window.delCanned = delCanned;

async function loadWelcome() {
  const w = await api('/api/bot/welcome');
  $('wcEnabled').checked = w.enabled;
  $('wcMessage').value = w.message || '';
}
$('wcSave').onclick = async () => {
  await api('/api/bot/welcome', { body: { enabled: $('wcEnabled').checked, message: $('wcMessage').value } });
  alert(t9n('تم حفظ رسالة الترحيب'));
};
window.delRule = delRule;

(async () => {
  let lic = { activated: true };
  try {
    lic = await fetch('/api/license/status').then((r) => r.json());
  } catch {}
  if (!lic.activated) {
    $('licInstance').textContent = lic.instance_id || '—';
    showLogin(true);
    $('licenseForm').hidden = false;
    $('loginForm').hidden = true;
    return;
  }
  await applyBrand();
  try {
    const { agent } = await api('/api/me');
    await initMe(agent);
    showLogin(false);
  } catch {
    try {
      const st = await fetch('/api/setup/status').then((r) => r.json());
      if (st.setup_needed) {
        showLogin(true);
        $('loginForm').hidden = true;
        $('setupForm').hidden = false;
      } else {
        showLogin(true);
      }
    } catch {
      showLogin(true);
    }
  }
  loadHealth();
  loadGuide().catch(() => {});
  loadConvos().catch(() => {});
  loadPhoneNumbers().catch(() => {});
  loadDashboard().catch(() => {});
  loadCannedPicker();
  setInterval(() => { if (me) { loadConvos().catch(() => {}); loadMessages().catch(() => {}); loadPhoneNumbers().catch(() => {}); } }, 5000);
})();

