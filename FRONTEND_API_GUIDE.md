# 프론트엔드 연동 가이드 (요청 참고용)

## 1. 기본 정보

- Base URL: `http://localhost:5000/api`
- Content-Type: `application/json`
- 날짜 형식: `YYYY-MM-DD` (예: `2026-05-25`)

## 2. 공통 응답 형식

### 성공

- 각 API별로 `team`, `expense`, `teams`, `rows` 등의 키로 반환

### 실패

```json
{
  "message": "에러 메시지",
  "details": "상세 정보(옵션)"
}
```

## 3. ENUM 값 (프론트 드롭다운 고정값 권장)

### `team_type`

- `Wave-Innovation`
- `Wave-Series`
- `Wave-Lab-1`
- `Wave-Lab-2`
- `Wave-Local-Practical`
- `Wave-Local-Experience`

### `season`

- `First Half`
- `Second Half`

### `fund_type`

- `Support Fund`
- `Talent Scholarship`

### `funding_purpose`

- `Office Supplies`
- `Printed & Promotional`
- `Meeting Expenses`
- `Participation Fee`
- `Materials Cost`
- `Outsourcing Fee`

## 4. 팀 API

### 4.1 대시보드 조회

- `GET /teams/dashboard`
- 팀별 잔액까지 포함 반환

```ts
type DashboardTeam = {
  id: number;
  team_name: string;
  team_type: string;
  season: string;
  support_fund: number;
  support_fund_used: number;
  support_fund_balance: number;
  talent_scholarship: number;
  talent_scholarship_used: number;
  talent_scholarship_balance: number;
  created_at: string;
  updated_at: string;
};
```

### 4.2 팀 생성

- `POST /teams`
- 필수: `team_name`, `team_type`, `season`
- 선택: `support_fund`, `talent_scholarship`
- 예산 금액을 생략하면 팀유형/시즌 기준 자동할당

```json
{
  "team_name": "Wave Alpha",
  "team_type": "Wave-Lab-1",
  "season": "First Half"
}
```

### 4.3 팀 상세 조회

- `GET /teams/:teamId`

### 4.4 팀 수정

- `PATCH /teams/:teamId`
- 시즌 전환 후 규칙값으로 예산 재세팅하려면:
  - `reset_budget_by_rule: true` 전달

```json
{
  "season": "Second Half",
  "reset_budget_by_rule": true
}
```

### 4.5 팀 삭제

- `DELETE /teams/:teamId`

### 4.6 팀 일괄 Import (신규)

- `POST /teams/import-teams`
- 목적: 전달받은 `rows`(팀분류/팀명) 기준으로 팀을 일괄 등록
- 팀 예산은 `팀분류 -> team_type` 매핑 후 시즌 기준 자동 세팅
- 요청:

```json
{
  "season": "First Half",
  "rows": [
    { "팀분류": "일반형 1부", "팀명": "buylow" },
    { "팀분류": "일반형 1부", "팀명": "3D1S" }
  ]
}
```

- 팀분류 매핑:
  - `혁신형` -> `Wave-Innovation`
  - `Series` -> `Wave-Series`
  - `일반형 1부` -> `Wave-Lab-1`
  - `일반형 2부` -> `Wave-Lab-2`
  - `LOCAL 실전창업형` -> `Wave-Local-Practical`
  - `LOCAL 창업체험형` -> `Wave-Local-Experience`

## 5. 사용내역(Expense) API

### 5.1 사용내역 목록 조회 + 필터

- `GET /teams/:teamId/expenses`
- Query:
  - `funding_purpose`
  - `fund_type`
  - `start_date` (`YYYY-MM-DD`)
  - `end_date` (`YYYY-MM-DD`)

예시:

`GET /teams/1/expenses?fund_type=Support%20Fund&start_date=2026-01-01&end_date=2026-06-30`

반환은 엑셀 호환 구조:

```json
{
  "schema": [
    "id",
    "team_id",
    "team_name",
    "executed_at",
    "fund_type",
    "funding_purpose",
    "item_name",
    "purpose",
    "specification",
    "unit_price",
    "quantity",
    "amount",
    "created_at",
    "updated_at"
  ],
  "rows": [
    {
      "id": 1,
      "team_id": 1,
      "team_name": "Wave Alpha",
      "executed_at": "2026-05-25",
      "fund_type": "Support Fund",
      "funding_purpose": "Printed & Promotional",
      "item_name": "Banner",
      "purpose": "Demo day promotion",
      "specification": "A1",
      "unit_price": 120000,
      "quantity": 2,
      "amount": 240000,
      "created_at": "2026-05-25T00:00:00.000Z",
      "updated_at": "2026-05-25T00:00:00.000Z"
    }
  ],
  "total_count": 1
}
```

### 5.2 사용내역 생성

- `POST /teams/:teamId/expenses`
- 필수:
  - `item_name`
  - `purpose`
  - `funding_purpose`
  - `fund_type`
  - `unit_price` (정수)
  - `quantity` (정수)
  - `executed_at` (`YYYY-MM-DD`)
- `amount`는 서버에서 `unit_price * quantity`로 계산

```json
{
  "item_name": "프린트 배너",
  "purpose": "데모데이 홍보",
  "funding_purpose": "Printed & Promotional",
  "fund_type": "Support Fund",
  "specification": "A1",
  "unit_price": 120000,
  "quantity": 2,
  "executed_at": "2026-05-25"
}
```

### 5.3 사용내역 수정

- `PATCH /teams/:teamId/expenses/:expenseId`
- 부분 수정 가능
- `unit_price` 또는 `quantity` 수정 시 `amount` 자동 재계산

### 5.4 사용내역 삭제

- `DELETE /teams/:teamId/expenses/:expenseId`

## 6. 프론트 구현 시 주의사항

- 숫자 필드는 문자열이 아닌 숫자로 전달
- 날짜는 반드시 `YYYY-MM-DD`
- `fund_type`, `funding_purpose`는 ENUM 문자열과 정확히 일치해야 함
- Import API의 `rows` 키 이름은 한글 그대로(`팀분류`, `팀명`)
- 검증 실패(400) 메시지를 사용자에게 그대로 표시하면 입력 가이드에 유리
- `DELETE` 성공은 본문 없이 `204` 응답이므로, 프론트에서는 상태코드로 성공 처리

## 7. `fetch` 예시

```ts
const API_BASE = "http://localhost:5000/api";

export async function createExpense(teamId: number, payload: any) {
  const res = await fetch(`${API_BASE}/teams/${teamId}/expenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "요청 실패");
  }
  return data.expense;
}

export async function getExpenseTable(teamId: number, query: Record<string, string>) {
  const qs = new URLSearchParams(query).toString();
  const res = await fetch(`${API_BASE}/teams/${teamId}/expenses?${qs}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "조회 실패");
  return data; // { schema, rows, total_count }
}
```
