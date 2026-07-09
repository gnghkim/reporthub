// 관리자 비밀번호 해시 생성: node scripts/hash-password.mjs <비밀번호>
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password) {
  console.error("사용법: node scripts/hash-password.mjs <비밀번호>");
  process.exit(1);
}

const hash = bcrypt.hashSync(password, 10);
console.log("bcrypt 해시:");
console.log(hash);
console.log("\n.env / .env.local 에 넣을 때 (Next.js가 $를 변수로 확장하므로 \\$ 이스케이프 필요):");
console.log(`ADMIN_PASSWORD_HASH=${hash.replaceAll("$", "\\$")}`);
console.log("\ndocker compose의 .env 에서 변수 치환 문제가 생기면 ($ → $$):");
console.log(`ADMIN_PASSWORD_HASH=${hash.replaceAll("$", "$$$$")}`);
