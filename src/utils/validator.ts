// 实现一个 validate 函数，用于验证请求体

interface Rule {
  required?: boolean; // 字段是否必须
  type?: string; // 字段类型
  minLength?: number; // 字段最小长度
  maxLength?: number; // 字段最大长度
  min?: number; //数字最小值
  max?: number; //数字最大值
}

type RequestBody = Record<string, any>;

/**
 * 验证请求体是否符合规则
 *
 * 支持的规则：
 *   required   {boolean}  — 字段是否必填
 *   type       {string}   — 期望的 typeof 类型（'string' | 'number' | 'boolean'）
 *   minLength  {number}   — 字符串最小长度
 *   maxLength  {number}   — 字符串最大长度
 *   min        {number}   — 数字最小值
 *   max        {number}   — 数字最大值
 *
 * @param {object} body  - 请求体数据
 * @param {object} rules - 验证规则
 * @returns {string[]}   - 错误信息列表，为空时表示验证通过
 */
export function validate(body: RequestBody, rules: Record<string, Rule>) {
  const error: string[] = [];
  for (const [field, rule] of Object.entries(rules)) {
    const value = body != null ? body[field] : undefined;

    // 必填验证
    if (
      rule.required &&
      (value === undefined || value === null || value === '')
    ) {
      error.push(`${field}是必填字段`);
      continue;
    }

    // 字段不存在，跳过后续验证
    if (value === undefined || value === null) continue;

    //类型验证
    if (rule.type && typeof value !== rule.type) {
      error.push(`${field}字段类型错误，期望${rule.type}，实际${typeof value}`);
      continue;
    }

    //字符串长度验证
    if (typeof value === 'string') {
      if (rule.minLength != null && value.length < rule.minLength) {
        error.push(`${field} 字段长度不能小于 ${rule.minLength}`);
      }
      if (rule.maxLength != null && value.length > rule.maxLength) {
        error.push(`${field} 字段长度不能大于 ${rule.maxLength}`);
      }
    }

    //数字大小范围
    if (typeof value === 'number') {
      if (rule.min != null && value < rule.min) {
        error.push(`${field} 字段大小不能小于 ${rule.min}`);
      }
      if (rule.max != null && value > rule.max) {
        error.push(`${field} 字段大小不能大于 ${rule.max}`);
      }
    }
  }
  return error;
}
