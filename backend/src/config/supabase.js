// ═══════════════════════════════════════════════════════════
// Supabase Configuration
// ═══════════════════════════════════════════════════════════
const { createClient } = require('@supabase/supabase-js');

// التحقق من وجود المتغيرات المطلوبة
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  throw new Error('Missing Supabase environment variables');
}

// ─────────────────────────────────────────────────────────
// Service Role Client (للـ Backend فقط)
// ─────────────────────────────────────────────────────────
// يتجاوز Row Level Security - استخدمه بحذر!
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// ─────────────────────────────────────────────────────────
// Anon Client (للتحقق من المستخدمين)
// ─────────────────────────────────────────────────────────
// يخضع لـ Row Level Security
const supabaseClient = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

// ─────────────────────────────────────────────────────────
// Helper Functions
// ─────────────────────────────────────────────────────────

/**
 * التحقق من صحة توكن المستخدم
 * @param {string} token - JWT token
 * @returns {Promise} - بيانات المستخدم
 */
async function verifyUserToken(token) {
  try {
    const { data: { user }, error } = await supabaseClient.auth.getUser(token);
    
    if (error) throw error;
    if (!user) throw new Error('User not found');
    
    return user;
  } catch (error) {
    throw new Error(`Token verification failed: ${error.message}`);
  }
}

/**
 * الحصول على بيانات المستخدم بواسطة ID
 * @param {string} userId 
 * @returns {Promise}
 */
async function getUserById(userId) {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    
    if (error) throw error;
    return data;
  } catch (error) {
    throw new Error(`Failed to get user: ${error.message}`);
  }
}

module.exports = {
  supabase,           // للعمليات التي تحتاج service role
  supabaseClient,     // للعمليات العادية
  verifyUserToken,
  getUserById
};

