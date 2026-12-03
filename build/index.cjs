"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: !0 });
}, __copyProps = (to, from, except, desc) => {
  if (from && typeof from == "object" || typeof from == "function")
    for (let key of __getOwnPropNames(from))
      !__hasOwnProp.call(to, key) && key !== except && __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: !0 }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  parse: () => parse,
  stringify: () => stringify
});
module.exports = __toCommonJS(index_exports);

// src/parse.ts
function parse(source) {
  if (typeof source != "string") throw TypeError("Source must be a string");
  let pos = 0, lineNumber = 1, ch, done = !1;
  next();
  let value = parseValue();
  if (skipWhitespace(), !done)
    throw new SyntaxError(errorSnippet());
  return expectValue(value), value;
  function next() {
    pos < source.length ? (ch = source[pos], pos++) : (ch = "", done = !0), ch === `
` && lineNumber++;
  }
  function lookahead(n) {
    return source.substring(pos, pos + n);
  }
  function parseValue() {
    var _a, _b, _c, _d, _e, _f, _g;
    return skipWhitespace(), (_g = (_f = (_e = (_d = (_c = (_b = (_a = parseRawString()) != null ? _a : parseString()) != null ? _b : parseNumber()) != null ? _c : parseObject()) != null ? _d : parseArray()) != null ? _e : parseKeyword("true", !0)) != null ? _f : parseKeyword("false", !1)) != null ? _g : parseKeyword("null", null);
  }
  function parseString() {
    if (ch !== '"') return;
    let str = "", escaped = !1;
    for (; ; )
      if (next(), escaped) {
        if (ch === "u") {
          if (next(), ch !== "{")
            throw new SyntaxError(
              errorSnippet(
                errorMap.u + " " + JSON.stringify(ch) + ' (expected "{")'
              )
            );
          let hex = "";
          for (; next(), ch !== "}"; ) {
            if (!isHexDigit(ch))
              throw new SyntaxError(
                errorSnippet(errorMap.u + " " + JSON.stringify(ch))
              );
            if (hex += ch, hex.length > 6)
              throw new SyntaxError(
                errorSnippet(errorMap.u + " (too many hex digits)")
              );
          }
          if (hex.length === 0)
            throw new SyntaxError(errorSnippet(errorMap.u));
          let codePoint = parseInt(hex, 16);
          if (codePoint > 1114111 || codePoint >= 55296 && codePoint <= 57343)
            throw new SyntaxError(errorSnippet(errorMap.u + " (out of range)"));
          str += String.fromCodePoint(codePoint);
        } else {
          let escapedChar = escapeMap[ch];
          if (!escapedChar)
            throw new SyntaxError(
              errorSnippet(errorMap.u + " " + JSON.stringify(ch))
            );
          str += escapedChar;
        }
        escaped = !1;
      } else if (ch === "\\")
        escaped = !0;
      else {
        if (ch === '"')
          break;
        if (ch === `
`)
          throw new SyntaxError(errorSnippet());
        if (ch < " " && ch !== "	" || ch === "\x7F")
          throw new SyntaxError(errorSnippet());
        str += ch;
      }
    return next(), str;
  }
  function parseRawString() {
    if (ch !== '"' || lookahead(2) !== '""') return;
    next(), next(), next();
    let hasLeadingNewline = !1;
    ch === "\r" && lookahead(1) === `
` && next(), ch === `
` && (hasLeadingNewline = !0, next());
    let str = "";
    for (; !done; ) {
      if (ch === '"' && lookahead(2) === '""') {
        if (next(), next(), next(), str === "" && !hasLeadingNewline)
          throw new SyntaxError(errorSnippet("Raw strings cannot be empty"));
        return str;
      }
      str += ch, next();
    }
    throw new SyntaxError(errorSnippet());
  }
  function parseNumber() {
    if (!isDigit(ch) && ch !== "-") return;
    let numStr = "", float = !1;
    if (ch === "-" && (numStr += ch, next(), !isDigit(ch)))
      throw new SyntaxError(errorSnippet());
    if (ch === "0")
      numStr += ch, next();
    else
      for (; isDigit(ch); )
        numStr += ch, next();
    if (ch === ".") {
      if (float = !0, numStr += ch, next(), !isDigit(ch))
        throw new SyntaxError(errorSnippet());
      for (; isDigit(ch); )
        numStr += ch, next();
    }
    if (ch === "e" || ch === "E") {
      if (float = !0, numStr += ch, next(), (ch === "+" || ch === "-") && (numStr += ch, next()), !isDigit(ch))
        throw new SyntaxError(errorSnippet());
      for (; isDigit(ch); )
        numStr += ch, next();
    }
    return float ? parseFloat(numStr) : toSafeNumber(numStr);
  }
  function parseObject() {
    if (ch !== "{") return;
    next(), skipWhitespace();
    let obj = {};
    if (ch === "}")
      return next(), obj;
    for (; ; ) {
      let keyPos = pos, key;
      if (ch === '"' ? key = parseString() : key = parseKey(), Object.prototype.hasOwnProperty.call(obj, key))
        throw pos = keyPos, new SyntaxError(
          errorSnippet(`Duplicate key ${JSON.stringify(key)}`)
        );
      if (skipWhitespace(), ch !== ":")
        throw new SyntaxError(errorSnippet());
      next();
      let value2 = parseValue();
      expectValue(value2), key === "__proto__" ? Object.defineProperty(obj, key, {
        value: value2,
        writable: !0,
        enumerable: !0,
        configurable: !0
      }) : obj[key] = value2;
      let newlineAfterValue = skipWhitespace();
      if (ch === "}")
        return next(), obj;
      if (ch === ",") {
        if (next(), skipWhitespace(), ch === "}")
          return next(), obj;
      } else {
        if (newlineAfterValue)
          continue;
        throw new SyntaxError(
          errorSnippet("Expected comma or newline between key-value pairs")
        );
      }
    }
  }
  function parseKey() {
    let identifier = "";
    for (; isKeyChar(ch); )
      identifier += ch, next();
    if (identifier === "")
      throw new SyntaxError(errorSnippet());
    return identifier;
  }
  function parseArray() {
    if (ch !== "[") return;
    next(), skipWhitespace();
    let array = [];
    if (ch === "]")
      return next(), array;
    for (; ; ) {
      let value2 = parseValue();
      expectValue(value2), array.push(value2);
      let newLineAfterValue = skipWhitespace();
      if (ch === "]")
        return next(), array;
      if (ch === ",") {
        if (next(), skipWhitespace(), ch === "]")
          return next(), array;
      } else {
        if (newLineAfterValue)
          continue;
        throw new SyntaxError(
          errorSnippet("Expected comma or newline between values")
        );
      }
    }
  }
  function parseKeyword(name, value2) {
    if (ch === name[0]) {
      for (let i = 1; i < name.length; i++)
        if (next(), ch !== name[i])
          throw new SyntaxError(errorSnippet());
      if (next(), isWhitespace(ch) || ch === "," || ch === "}" || ch === "]" || done)
        return value2;
      throw new SyntaxError(errorSnippet());
    }
  }
  function skipWhitespace() {
    let hasNewline = !1;
    for (; isWhitespace(ch); )
      hasNewline || (hasNewline = ch === `
`), next();
    let hasNewlineAfterComment = skipComment();
    return hasNewline || hasNewlineAfterComment;
  }
  function skipComment() {
    if (ch === "#") {
      for (; !done && ch !== `
`; )
        next();
      return skipWhitespace();
    }
    return !1;
  }
  function isWhitespace(ch2) {
    return ch2 === " " || ch2 === `
` || ch2 === "	" || ch2 === "\r";
  }
  function isHexDigit(ch2) {
    return ch2 >= "0" && ch2 <= "9" || ch2 >= "A" && ch2 <= "F";
  }
  function isDigit(ch2) {
    return ch2 >= "0" && ch2 <= "9";
  }
  function isKeyChar(ch2) {
    return ch2 >= "A" && ch2 <= "Z" || ch2 >= "a" && ch2 <= "z" || ch2 >= "0" && ch2 <= "9" || ch2 === "_" || ch2 === "-";
  }
  function toSafeNumber(str) {
    if (str == "-0") return -0;
    let num = Number(str);
    if (num >= Number.MIN_SAFE_INTEGER && num <= Number.MAX_SAFE_INTEGER)
      return num;
    let big = BigInt(str), I64_MIN = -(2n ** 63n), I64_MAX = 2n ** 63n - 1n;
    if (big < I64_MIN || big > I64_MAX)
      throw new SyntaxError(
        `Integer ${str} is outside the 64-bit signed integer range on line ${lineNumber}.`
      );
    return big;
  }
  function expectValue(value2) {
    if (value2 === void 0)
      throw new SyntaxError(errorSnippet());
  }
  function errorSnippet(message = `Unexpected character ${JSON.stringify(ch)}`) {
    ch || (message = "Unexpected end of input");
    let lines = source.substring(pos - 40, pos).split(`
`), lastLine = lines.at(-1) || "", postfix = source.substring(pos, pos + 40).split(`
`, 1).at(0) || "";
    lastLine === "" && (lastLine = lines.at(-2) || "", lastLine += " ", lineNumber--, postfix = "");
    let snippet = `    ${lastLine}${postfix}
`, pointer = `    ${".".repeat(Math.max(0, lastLine.length - 1))}^
`;
    return `${message} on line ${lineNumber}.

${snippet}${pointer}`;
  }
}
var escapeMap = {
  '"': '"',
  "\\": "\\",
  n: `
`,
  r: "\r",
  t: "	"
}, errorMap = {
  u: "Invalid escape sequence"
};

// src/stringify.ts
function stringify(value) {
  return doStringify(value, 0);
}
function doStringify(value, level) {
  let kind = value === null ? "null" : Array.isArray(value) ? "array" : typeof value;
  switch (kind) {
    case "string":
      return quoteString(value);
    case "boolean":
      return `${value}`;
    case "bigint": {
      let I64_MIN = -(2n ** 63n), I64_MAX = 2n ** 63n - 1n;
      if (value < I64_MIN || value > I64_MAX)
        throw new Error(
          `Integer ${value} is outside the 64-bit signed integer range`
        );
      return `${value}`;
    }
    case "number": {
      if (!Number.isFinite(value))
        throw new Error(`Cannot encode ${value} as a MAML value`);
      let str = `${value}`;
      if (!str.includes(".") && !str.includes("e") && !Number.isSafeInteger(value))
        throw new Error(
          `Integer ${value} cannot be represented losslessly as a number, use BigInt instead`
        );
      return str;
    }
    case "null":
    case "undefined":
      return "null";
    case "array": {
      let len = value.length;
      if (len === 0) return "[]";
      let childIndent = getIndent(level + 1), parentIndent = getIndent(level), out = `[
`;
      for (let i = 0; i < len; i++)
        i > 0 && (out += `
`), out += childIndent + doStringify(value[i], level + 1);
      return out + `
` + parentIndent + "]";
    }
    case "object": {
      let keys = Object.keys(value), len = keys.length;
      if (len === 0) return "{}";
      let childIndent = getIndent(level + 1), parentIndent = getIndent(level), out = `{
`;
      for (let i = 0; i < len; i++) {
        i > 0 && (out += `
`);
        let key = keys[i];
        out += childIndent + doKeyStringify(key) + ": " + doStringify(value[key], level + 1);
      }
      return out + `
` + parentIndent + "}";
    }
    default:
      throw new Error(`Unsupported value type: ${kind}`);
  }
}
function quoteString(s) {
  let out = '"';
  for (let c of s) {
    let code = c.codePointAt(0);
    c === '"' ? out += '\\"' : c === "\\" ? out += "\\\\" : c === `
` ? out += "\\n" : c === "\r" ? out += "\\r" : c === "	" ? out += "\\t" : code < 32 || code === 127 ? out += `\\u{${code.toString(16).toUpperCase()}}` : out += c;
  }
  return out + '"';
}
var KEY_RE = /^[A-Za-z0-9_-]+$/;
function doKeyStringify(key) {
  return KEY_RE.test(key) ? key : quoteString(key);
}
function getIndent(level) {
  return " ".repeat(2 * level);
}
//# sourceMappingURL=index.cjs.map
