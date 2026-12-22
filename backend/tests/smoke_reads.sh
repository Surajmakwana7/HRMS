#!/usr/bin/env bash
# Hits every GET endpoint with a real token and reports any non-200.
# Usage: BASE=http://localhost:8008 ./tests/smoke_reads.sh
set -u
BASE="${BASE:-http://localhost:8008}"
USER="${USER_NAME:-admin}"
PASS="${USER_PASS:-admin12345}"

T=$(curl -sS -X POST "$BASE/api/login" -H 'Content-Type: application/json' \
      -d "{\"loginOremail\":\"$USER\",\"password\":\"$PASS\"}" \
    | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])') || exit 1

ENDPOINTS="employee/ deleted-employee/ employee-with-name celebration project-access-employee
show-department/ show-role/ parent-role/ userlist getDetails global-search?q=ad
address/ bankdetails/ eduction/ work/ nominee/ document/ technology technology/
leave/0/ leave-request-details/ pending-leave-request leave-balance leave-balance-sheet
excel-leave excel-leave/uploads excel-leave/discrepancies get-holidays
leave-calendar?month=12&year=2026 live-attendance absentees
missed-punch-alert/today missed-punch-alert/history get_ip_setting
project/ project-names project-employee/ project-tree-view show-employee/1
find-employee-name-from-project board archive task/1 task-actions task-assignment
task-comment label/ task-label-relations priority project-time-logs project-time-spent
employee-wise-logs project-wise-logs project-task-wise-logs
interview past-interview get-credential/ shared-credential-list
get-publicAnnouncement/ publicPopupAnnouncement/ get-all-announcement/
get-all-incidents get-incident-employee get_all_handover_emp_list
get_handover_emp_list/1 get-all-notification/ get-feedback get-feedback-count
find-party get-party show-employee_list assets/ model/ brand/ item/ supplier/
user-logs/ release/latest
employee/?project_id=1&project_emp_type=exclude archive?project_id=1
leave/undefined/ leave-dates/1
address/1/ bankdetails/1 eduction/1/ work/1/ nominee/1/ document/1"

fails=0; total=0
for ep in $ENDPOINTS; do
  total=$((total + 1))
  code=$(curl -sS -o /tmp/smoke_out.json -w '%{http_code}' "$BASE/api/$ep" -H "Authorization: $T")
  if [ "$code" != "200" ]; then
    echo "FAIL GET /$ep -> $code $(head -c 120 /tmp/smoke_out.json)"
    fails=$((fails + 1))
  fi
done
echo "$total endpoints, $fails failed"
[ "$fails" -eq 0 ]
