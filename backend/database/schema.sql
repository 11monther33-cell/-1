-- ═══════════════════════════════════════════════════════════
--  جدول البوتات (Bots)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE bots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  bot_token TEXT NOT NULL UNIQUE,
  bot_username TEXT,
  bot_name TEXT,
  is_active BOOLEAN DEFAULT true,
  webhook_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index للبحث السريع
CREATE INDEX idx_bots_user_id ON bots(user_id);
CREATE INDEX idx_bots_token ON bots(bot_token);

-- تعليق توضيحي
COMMENT ON TABLE bots IS 'جدول يحفظ معلومات جميع البوتات المسجلة في المنصة';
COMMENT ON COLUMN bots.bot_token IS 'توكن البوت من @BotFather (يجب أن يكون فريد)';
COMMENT ON COLUMN bots.is_active IS 'حالة البوت: true = يعمل، false = متوقف';

-- ═══════════════════════════════════════════════════════════
--  جدول البرومبتات (Prompts)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE prompts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID REFERENCES bots(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  system_prompt TEXT DEFAULT 'You are a helpful customer support assistant.',
  is_active BOOLEAN DEFAULT false,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_prompts_bot_id ON prompts(bot_id);
CREATE INDEX idx_prompts_active ON prompts(bot_id, is_active) WHERE is_active = true;

COMMENT ON TABLE prompts IS 'جدول يحفظ البرومبتات (التعليمات) للذكاء الاصطناعي';
COMMENT ON COLUMN prompts.content IS 'محتوى البرومبت الرئيسي';
COMMENT ON COLUMN prompts.system_prompt IS 'System prompt للذكاء الاصطناعي';
COMMENT ON COLUMN prompts.is_active IS 'فقط برومبت واحد يمكن أن يكون نشط لكل بوت';

-- ═══════════════════════════════════════════════════════════
--  جدول المحادثات (Conversations)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID REFERENCES bots(id) ON DELETE CASCADE NOT NULL,
  telegram_user_id BIGINT NOT NULL,
  telegram_username TEXT,
  telegram_first_name TEXT,
  telegram_last_name TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  message_count INTEGER DEFAULT 0,
  is_archived BOOLEAN DEFAULT false
);

CREATE INDEX idx_conversations_bot_id ON conversations(bot_id);
CREATE INDEX idx_conversations_telegram_user ON conversations(telegram_user_id);
CREATE INDEX idx_conversations_last_message ON conversations(last_message_at DESC);
CREATE UNIQUE INDEX idx_conversations_bot_user ON conversations(bot_id, telegram_user_id) 
  WHERE is_archived = false;

COMMENT ON TABLE conversations IS 'جدول يحفظ جميع المحادثات بين البوتات والمستخدمين';
COMMENT ON COLUMN conversations.telegram_user_id IS 'معرف المستخدم في التليجرام (Telegram User ID)';

-- ═══════════════════════════════════════════════════════════
--  جدول الرسائل (Messages)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  model_used TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX idx_messages_conversation_created ON messages(conversation_id, created_at);

COMMENT ON TABLE messages IS 'جدول يحفظ جميع الرسائل في المحادثات';
COMMENT ON COLUMN messages.role IS 'دور المرسل: user (العميل), assistant (البوت), system (النظام)';
COMMENT ON COLUMN messages.tokens_used IS 'عدد الـ tokens المستخدمة في هذه الرسالة';

-- ═══════════════════════════════════════════════════════════
--  جدول الإحصائيات اليومية (Analytics)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID REFERENCES bots(id) ON DELETE CASCADE NOT NULL,
  date DATE NOT NULL,
  total_messages INTEGER DEFAULT 0,
  unique_users INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  total_conversations INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(bot_id, date)
);

CREATE INDEX idx_analytics_bot_date ON analytics(bot_id, date DESC);

COMMENT ON TABLE analytics IS 'جدول يحفظ الإحصائيات اليومية لكل بوت';

-- ═══════════════════════════════════════════════════════════
--  جدول السجلات (Logs) - اختياري للتشخيص
-- ═══════════════════════════════════════════════════════════
CREATE TABLE bot_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID REFERENCES bots(id) ON DELETE CASCADE,
  log_type TEXT NOT NULL CHECK (log_type IN ('info', 'warning', 'error')),
  message TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_bot_logs_bot_id ON bot_logs(bot_id);
CREATE INDEX idx_bot_logs_created_at ON bot_logs(created_at DESC);
CREATE INDEX idx_bot_logs_type ON bot_logs(log_type);

COMMENT ON TABLE bot_logs IS 'جدول لحفظ سجلات الأخطاء والأحداث';

-- ═══════════════════════════════════════════════════════════
--  Functions (دوال مساعدة)
-- ═══════════════════════════════════════════════════════════

-- دالة لتحديث updated_at تلقائياً
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers لتحديث updated_at
CREATE TRIGGER update_bots_updated_at
  BEFORE UPDATE ON bots
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prompts_updated_at
  BEFORE UPDATE ON prompts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- دالة لحساب عدد الرسائل في المحادثة
CREATE OR REPLACE FUNCTION update_conversation_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET 
    message_count = message_count + 1,
    last_message_at = NOW()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversation_stats_trigger
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_stats();

-- ═══════════════════════════════════════════════════════════
--  Row Level Security (RLS) - الأمان
-- ═══════════════════════════════════════════════════════════

-- تفعيل RLS على جميع الجداول
ALTER TABLE bots ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompts ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE bot_logs ENABLE ROW LEVEL SECURITY;

-- ─────────────────────────────────────────────────────────
-- سياسات الأمان للبوتات (Bots)
-- ─────────────────────────────────────────────────────────

-- المستخدم يمكنه رؤية بوتاته فقط
CREATE POLICY "Users can view own bots"
  ON bots FOR SELECT
  USING (auth.uid() = user_id);

-- المستخدم يمكنه إضافة بوت جديد
CREATE POLICY "Users can insert own bots"
  ON bots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- المستخدم يمكنه تحديث بوتاته فقط
CREATE POLICY "Users can update own bots"
  ON bots FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- المستخدم يمكنه حذف بوتاته فقط
CREATE POLICY "Users can delete own bots"
  ON bots FOR DELETE
  USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────
-- سياسات الأمان للبرومبتات (Prompts)
-- ─────────────────────────────────────────────────────────

CREATE POLICY "Users can view prompts of own bots"
  ON prompts FOR SELECT
  USING (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert prompts for own bots"
  ON prompts FOR INSERT
  WITH CHECK (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update prompts of own bots"
  ON prompts FOR UPDATE
  USING (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete prompts of own bots"
  ON prompts FOR DELETE
  USING (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────
-- سياسات الأمان للمحادثات (Conversations)
-- ─────────────────────────────────────────────────────────

CREATE POLICY "Users can view conversations of own bots"
  ON conversations FOR SELECT
  USING (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────
-- سياسات الأمان للرسائل (Messages)
-- ─────────────────────────────────────────────────────────

CREATE POLICY "Users can view messages of own bot conversations"
  ON messages FOR SELECT
  USING (
    conversation_id IN (
      SELECT c.id FROM conversations c
      JOIN bots b ON c.bot_id = b.id
      WHERE b.user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────
-- سياسات الأمان للإحصائيات (Analytics)
-- ─────────────────────────────────────────────────────────

CREATE POLICY "Users can view analytics of own bots"
  ON analytics FOR SELECT
  USING (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────
-- سياسات الأمان للسجلات (Logs)
-- ─────────────────────────────────────────────────────────

CREATE POLICY "Users can view logs of own bots"
  ON bot_logs FOR SELECT
  USING (
    bot_id IN (
      SELECT id FROM bots WHERE user_id = auth.uid()
    )
  );

-- ═══════════════════════════════════════════════════════════
--  إنشاء Views مساعدة (اختياري)
-- ═══════════════════════════════════════════════════════════

-- View لعرض البوتات مع إحصائياتها
CREATE VIEW bots_with_stats AS
SELECT 
  b.*,
  COUNT(DISTINCT c.id) as total_conversations,
  COUNT(m.id) as total_messages,
  MAX(c.last_message_at) as last_activity
FROM bots b
LEFT JOIN conversations c ON b.id = c.bot_id
LEFT JOIN messages m ON c.id = m.conversation_id
GROUP BY b.id;

