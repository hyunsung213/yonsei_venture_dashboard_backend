# 미래창업지원단 창업팀 자금 관리 시스템 백엔드

Node.js + Express + Sequelize 기반 백엔드입니다.

## 1. 실행 방법

```bash
npm install
cp .env.example .env
npm start
```

기본값은 `sqlite`(`./database.sqlite`)를 사용합니다.

## Docker 배포 (Linux 서버)

### 1) 서버에서 코드 받기

```bash
git clone https://github.com/hyunsung213/yonsei_venture_dashboard_backend.git
cd yonsei_venture_dashboard_backend
```

### 2) 컨테이너 실행

```bash
docker compose up -d --build
```

- API: `http://<SERVER_IP>:5000`
- DB: PostgreSQL (`docker-compose.yml` 기준)

### 3) DB 초기 데이터 주입 (원할 때 직접 실행)

처음 DB를 열었을 때, 아래 명령으로 팀 기본 데이터를 넣습니다.

```bash
docker compose exec app npm run import:teams
```

- `data/team-members.json` 파일에서 `팀분류`, `팀명` 기준으로 팀 데이터만 반영
- 팀분류 기준으로 `team_type` 매핑 후 시즌 예산 자동 세팅

## 2. 핵심 기능

- 팀 생성/조회/수정/삭제
- 팀 유형 + 시즌 기반 기본 예산 자동 할당
- 반기 전환 시 규칙 기반 예산 재설정(`reset_budget_by_rule=true`)
- 사용내역 CRUD
- 지원금 용도별 검증
  - 건당 금액 제한
  - 카테고리별 지원금 총액 비율 제한
  - 잔액 초과 지출 방지
- 팀별 전체 대시보드 조회
- 팀별 집행내역 필터링 조회
- 엑셀 복붙 호환 정형 스키마(`schema + rows`)
- 팀 일괄 Import API 및 스크립트

## 3. API 요약

### Health

- `GET /api/health`

### Teams

- `GET /api/teams/dashboard`
- `POST /api/teams/import-teams`
- `POST /api/teams`
- `GET /api/teams/:teamId`
- `PATCH /api/teams/:teamId`
- `DELETE /api/teams/:teamId`

### Expenses

- `GET /api/teams/:teamId/expenses`
  - Query: `funding_purpose`, `fund_type`, `start_date`, `end_date`
- `POST /api/teams/:teamId/expenses`
- `GET /api/teams/:teamId/expenses/:expenseId`
- `PATCH /api/teams/:teamId/expenses/:expenseId`
- `DELETE /api/teams/:teamId/expenses/:expenseId`

## 4. 주요 요청 예시

### 팀 생성 (자동 예산 할당)

```json
{
  "team_name": "Wave Alpha",
  "team_type": "Wave-Lab-1",
  "season": "First Half"
}
```

### 팀 시즌 전환 + 예산 재설정

```json
{
  "season": "Second Half",
  "reset_budget_by_rule": true
}
```

### 사용내역 생성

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

## 5. ENUM 값

### team_type

- `Wave-Innovation`
- `Wave-Series`
- `Wave-Lab-1`
- `Wave-Lab-2`
- `Wave-Local-Practical`
- `Wave-Local-Experience`

### season

- `First Half`
- `Second Half`

### fund_type

- `Support Fund`
- `Talent Scholarship`

### funding_purpose

- `Office Supplies`
- `Printed & Promotional`
- `Meeting Expenses`
- `Participation Fee`
- `Materials Cost`
- `Outsourcing Fee`

## 6. 팀 데이터 일괄 입력

입력 파일 기본 경로: `data/team-members.json`

```bash
npm run import:teams
```

특정 파일/시즌 지정:

```bash
node scripts/importTeams.js ./data/team-members.json "First Half"
```
