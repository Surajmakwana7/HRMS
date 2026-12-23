"""The `/api` surface.

Every path is copied verbatim from the `endpoint:` declarations in the
recovered client's `src/APIs/*.js`. They are hand-rolled rather than
REST-conventional (`/eduction`, `/getuser`, `/show-employee/{id}`,
`/publicPopupAnnouncementUpdate/`), so no router produces them and the list
stays explicit on purpose. Trailing slashes are load-bearing: the client sends
exactly what is written here.
"""

from django.urls import path

from accounts import employee_views as emp
from accounts import views as auth_views
from attendance import views as att
from employee_profile import views as profile
from inventory import views as inv
from knowledge import views as kt
from payroll import views as pay
from timesheet import views as ts
from leave import views as lv
from projects import views as proj
from assistant import policy_views as assistant_policy_views
from assistant import views as assistant_views
from recruitment import views as rec
from core import uploads
from workspace import views as ws

urlpatterns = [
    # ---------------------------------------------------------------- auth
    path("login", auth_views.login),
    path("refresh-token", auth_views.refresh_token),
    path("getuser", auth_views.get_user),
    path("check-token", auth_views.check_token),
    path("forgot-password", auth_views.forgot_password),
    path("reset-password-token-check", auth_views.reset_password_token_check),
    path("reset-password/<str:token>", auth_views.reset_password),
    path("change-password", auth_views.change_password),

    # ----------------------------------------------------------- employees
    path("employee/", emp.EmployeeListView.as_view()),
    path("employee/<str:pk>", emp.employee_detail),
    path("deleted-employee/", emp.DeletedEmployeeListView.as_view()),
    path("upload-image/<int:pk>", emp.upload_image),
    path("employee-with-name", emp.employee_with_name),
    path("find-employee-from-easy-time-id/<str:pk>", emp.find_employee_by_easy_time_id),
    path("celebration", emp.celebration),
    path("add-slack-id", emp.add_slack_id),
    path("technical-employee-view", emp.technical_employee_view),
    path("project-access-employee", emp.project_access_employee),
    path("send-notification-to-employee", ws.send_notification_to_employee),

    # --------------------------------------------------------- departments
    path("show-department/", emp.DepartmentListView.as_view()),
    path("department", emp.department_collection),
    path("department/<int:pk>", emp.update_department),

    # --------------------------------------------------------------- roles
    path("show-role/", emp.RoleListView.as_view()),
    path("parent-role/", emp.ParentRoleListView.as_view()),
    path("senior-role/", emp.senior_role_list),
    path("assign_senior/", emp.assign_senior),
    path("assign_senior/<int:pk>", emp.get_assign_senior),
    path("role", emp.role_collection),
    path("role/<int:pk>", emp.update_role),

    # --------------------------------------------------- users + dashboard
    path("userlist", emp.UserListView.as_view()),
    path("user", emp.create_user),
    path("user/<int:pk>", emp.user_detail),
    path("user-flag-manage/<int:pk>", emp.user_flag_manage),
    path("user-join/", emp.user_join),
    path("submit-form", emp.submit_form),
    path("invite", emp.invite_user),
    path("getDetails", emp.dashboard_details),
    path("global-search", ws.global_search),

    # ---------------------------------------------------- employee profile
    path("address", profile.address_collection),
    path("address/", profile.address_list),
    path("address/<str:pk>", profile.address_detail),
    path("address/<str:pk>/", profile.address_detail),

    path("bankdetails", profile.bank_collection),
    path("bankdetails/", profile.bank_list),
    path("bankdetails/<str:pk>", profile.bank_detail),

    path("eduction", profile.education_collection),
    path("eduction/", profile.education_list),
    path("eduction/<str:pk>", profile.education_detail),
    path("eduction/<str:pk>/", profile.education_detail),

    path("work", profile.work_collection),
    path("work/", profile.work_list),
    path("work/<str:pk>", profile.work_detail),
    path("work/<str:pk>/", profile.work_detail),

    path("nominee", profile.nominee_collection),
    path("nominee/", profile.nominee_list),
    path("nominee/<str:pk>", profile.nominee_detail),
    path("nominee/<str:pk>/", profile.nominee_detail),

    path("document", profile.document_collection),
    path("document/", profile.document_list),
    path("document/<str:pk>", profile.document_detail),

    path("technology", profile.employee_technology),
    path("technology/", profile.technology_list),

    # --------------------------------------------------------------- leave
    path("leave", lv.leave_collection),
    path("leave/<str:pk>/", lv.LeaveListView.as_view()),
    path("leave-request-details/", lv.LeaveRequestDetailsView.as_view()),
    path("pending-leave-request", lv.PendingLeaveListView.as_view()),
    path("update-leave-status/<int:pk>", lv.update_leave_status),
    path("acknowledge-leave/<int:pk>", lv.acknowledge_leave),
    path("leave-dates/<int:pk>", lv.leave_dates),
    path("update-leave-date", lv.update_leave_date),
    path("delete-leave-date", lv.delete_leave_date),

    path("leave-balance", lv.leave_balance),
    path("leave-balance-sheet", lv.LeaveBalanceSheetView.as_view()),
    path("leave-balance-recompute", lv.recompute_leave_balance),
    path("excel-leave-employee/<str:pk>", lv.excel_leave_employee),

    path("excel-leave", lv.excel_leave),
    path("excel-leave/upload", lv.excel_leave),
    path("excel-leave/<int:pk>", lv.excel_leave_row_update),
    path("excel-leave/uploads", lv.excel_leave_uploads),
    path("excel-leave/discrepancies", lv.excel_leave_discrepancies),
    path("excel-leave/discrepancies/<int:pk>/resolve", lv.resolve_discrepancy),

    path("get-holidays", lv.get_holidays),
    path("leave-calendar", lv.leave_calendar),
    path("holidays", lv.create_holiday),
    path("holidays/<int:pk>", lv.holiday_detail),

    # ---------------------------------------------------------- attendance
    path("punch-in-or-out", att.punch_in_or_out),
    path("punch-out-all-employee", att.punch_out_all_employee),
    path("punch-analysis", att.punch_analysis),
    path("employee-punch-detail", att.employee_punch_detail),
    path("employee-attendance-data", att.employee_attendance_data),
    path("all-employee-attendance-data", att.all_employee_attendance_data),
    path("monthly-attendance-report", att.monthly_attendance_report),
    path("live-attendance", att.live_attendance),
    path("absentees", att.absentees),
    path("employee-forgot-punch", att.employee_forgot_punch),
    path("send-forgot-puch-mail", att.send_forgot_punch_mail),
    path("missed-punch-alert/today", att.missed_punch_today),
    path("missed-punch-alert/history", att.missed_punch_history),
    path("missed-punch-alert/add-leave", att.missed_punch_add_leave),
    path("get_ip_setting", att.get_ip_setting),
    path("admin-setting", att.admin_setting),

    # ------------------------------------------------------------ projects
    path("project", proj.project_collection),
    path("project/", proj.ProjectListView.as_view()),
    path("project/<int:pk>", proj.project_detail),
    path("project-names", proj.project_names),
    path("upload-logo", proj.upload_logo),
    path("upload-logo/", uploads.upload_logo),
    path("uploadCV", uploads.upload_cv),
    path("document-upload/<str:document_type>/<int:pk>", uploads.document_upload),

    path("project-employee", proj.project_employee_collection),
    path("project-employee/", proj.project_employee_list),
    path("project-employee/<int:pk>", proj.project_employee_detail),
    path("show-employee/<str:pk>", proj.show_employee),
    path("project-members/<int:pk>", proj.project_members),
    path("project-tree-view", proj.project_tree_view),
    path("create-employee-notes", proj.create_employee_notes),
    path("start-working-on-project", proj.start_working_on_project),
    path("find-employee-name-from-project", proj.employee_by_project),

    path("board", proj.board_collection),
    path("board/<int:pk>", proj.board_detail),
    path("archive", proj.archived_list),

    path("task/<int:pk>", proj.task_or_list),
    path("task", proj.create_task),
    path("task-file/<int:pk>", proj.task_file),
    path("task-resend/<int:pk>", proj.task_resend),
    path("task-actions", proj.task_actions),
    path("task-assignment", proj.task_assignment),
    path("task-assignment/<int:pk>", proj.task_assignment_detail),
    path("task-assignment-working-member", proj.task_assignment_working_member),
    path("task-comment", proj.task_comment),
    path("task-comment/<int:pk>", proj.task_comment_detail),
    path("mark-as-read-comment", proj.mark_comment_read),
    path("label", proj.label_collection),
    path("label/", proj.label_list),
    path("label/<int:pk>", proj.label_detail),
    path("task-label-relations", proj.task_label_relations),
    path("task-label-relations/<int:pk>", proj.task_label_relation_detail),
    path("priority", proj.priority_list),

    path("project-time-logs", proj.project_time_logs),
    path("project-time-spent", proj.project_time_spent),
    path("employee-wise-logs", proj.employee_wise_logs),
    path("project-wise-logs", proj.project_wise_logs),
    path("project-task-wise-logs", proj.task_wise_logs),

    # ---------------------------------------------------------- interviews
    path("interview", rec.InterviewListView.as_view()),
    path("past-interview", rec.PastInterviewListView.as_view()),
    path("create-interview", rec.create_interview),
    path("update-interview/<int:pk>", rec.update_interview),
    path("delete-interview", rec.delete_interview),
    path("send-interview-email/<int:pk>", rec.send_interview_email),
    path("feedback-from-employee/<int:pk>", rec.interview_feedback),

    # --------------------------------------------------------- credentials
    path("get-credential/", ws.get_credentials),
    path("create-credential/", ws.create_credential),
    path("update-credential/<int:pk>", ws.update_credential),
    path("delete-credential", ws.delete_credential),
    path("share-credential/", ws.share_credential),
    path("shared-credential-list", ws.shared_credential_list),
    path("remove-credential-access/<int:pk>", ws.remove_credential_access),
    path("pin-credential/", ws.pin_credential),
    path("pin-credential-sharing/", ws.pin_credential_sharing),

    # ------------------------------------------------------- announcements
    path("get-publicAnnouncement/", ws.public_announcement_list),
    path("publicAnnouncement", ws.announcement_collection),
    path("publicAnnouncement/<int:pk>", ws.announcement_detail),
    path("publicPopupAnnouncement/", ws.popup_announcement_list),
    path("publicPopupAnnouncementUpdate/", ws.popup_announcement_update),
    path("get-all-announcement/", ws.all_announcements),
    path("read-announcement/", ws.read_announcement),

    # ----------------------------------------------------------- incidents
    path("incident", ws.create_incident),
    path("get-all-incidents", ws.incident_list),
    path("get-incident/<int:pk>", ws.incident_detail),
    path("update-incident/<int:pk>", ws.update_incident),
    path("delete-incident/<int:pk>", ws.delete_incident),
    path("get-incident-employee", ws.incident_employees),

    # ------------------------------------------------------------ handover
    path("get_all_handover_emp_list", ws.handover_list),
    path("get_handover_emp_list/<int:pk>", ws.handover_for_employee),
    path("create_handover_emp_notes/<int:pk>", ws.create_handover_notes),
    path("update_handover_emp_notes/<int:pk>", ws.update_handover_notes),
    path("upload_handover_file/<int:pk>", ws.upload_handover_file),
    path("delete_handover_file/<int:pk>", ws.delete_handover_file),

    # ------------------------------------------------------- notifications
    path("get-all-notification/", ws.notification_list),
    path("delete-notification/", ws.delete_notification),
    path("employee-push-notification/<int:employee_id>", ws.employee_push_subscription),

    # ----------------------------------------------------------- assistant
    path("assistant/chat", assistant_views.chat),
    path("assistant/attachment", assistant_views.attachment),
    path("assistant/chat/stream", assistant_views.chat_stream),
    # The policy library: uploading here is how AskHR learns a policy.
    path("policy-documents", assistant_policy_views.policy_document_list),
    path("policy-document/upload", assistant_policy_views.policy_document_upload),
    path("policy-document/reingest", assistant_policy_views.policy_document_reingest),
    path("policy-document/set-active", assistant_policy_views.policy_document_set_active),
    path("policy-document/delete", assistant_policy_views.policy_document_delete),
    path("policy-document/sections", assistant_policy_views.policy_sections),

    # -------------------------------------------------- knowledge transfer
    path("knowledge-transfer/", kt.knowledge_transfer_list),
    path("knowledge-transfer", kt.knowledge_transfer_collection),
    path("knowledge-transfer/<int:pk>", kt.knowledge_transfer_detail),
    path("knowledge-transfer-summary", kt.knowledge_transfer_summary),
    path("knowledge-transfer-respond/<int:pk>", kt.knowledge_transfer_respond),
    path("knowledge-transfer-complete/<int:pk>", kt.knowledge_transfer_complete),
    path("knowledge-transfer-cancel/<int:pk>", kt.knowledge_transfer_cancel),
    path("knowledge-transfer-file/<int:pk>", kt.knowledge_transfer_file),
    path("knowledge-transfer-file-detail/<int:pk>", kt.knowledge_transfer_file_detail),

    # -------------------------------------------------- timesheet
    path("timesheet/", ts.timesheet_list),
    path("timesheet", ts.timesheet_collection),
    path("timesheet/<int:pk>", ts.timesheet_detail),
    path("timesheet-summary", ts.timesheet_summary),
    path("timesheet-entry", ts.timesheet_entry_collection),
    path("timesheet-entry/<int:pk>", ts.timesheet_entry_detail),
    path("timesheet-submit/<int:pk>", ts.timesheet_submit),
    path("timesheet-review/<int:pk>", ts.timesheet_review),
    path("timesheet-reopen/<int:pk>", ts.timesheet_reopen),
    path("timesheet-export/<int:pk>", ts.timesheet_export),

    # -------------------------------------------------- salary slips
    path("salary-slip/", pay.salary_slip_list),
    path("salary-slip", pay.salary_slip_collection),
    path("salary-slip/<int:pk>", pay.salary_slip_detail),
    path("salary-slip-summary", pay.salary_slip_summary),
    path("salary-slip-download/<int:pk>", pay.salary_slip_download),
    path("salary-slip-acknowledge/<int:pk>", pay.salary_slip_acknowledge),

    # ------------------------------------------------------------ feedback
    path("create-feedback", ws.create_feedback),
    path("get-feedback", ws.get_feedback),
    path("get-feedback-count", ws.get_feedback_count),
    path("read-feedback", ws.read_feedback),
    path("send-bug-or-suggetions", ws.send_bug_or_suggestion),

    # --------------------------------------------------------------- party
    path("party", ws.create_party),
    path("find-party", ws.find_party),
    path("get-party", ws.get_party),
    path("response-party", ws.response_party),
    path("close-party", ws.close_party),
    path("show-employee_list", ws.party_employee_list),

    # ----------------------------------------------------------- inventory
    path("assets", inv.asset_collection),
    path("assets/", inv.asset_list),
    path("assets/<int:pk>", inv.asset_detail),
    path("assign-asset", inv.assign_asset),
    path("model", inv.model_collection),
    path("model/", inv.model_list),
    path("model/<int:pk>", inv.model_detail),
    path("brand", inv.brand_collection),
    path("brand/", inv.brand_list),
    path("brand/<int:pk>", inv.brand_detail),
    path("item", inv.item_collection),
    path("item/", inv.item_list),
    path("item/<int:pk>", inv.item_detail),
    path("supplier", inv.supplier_collection),
    path("supplier/", inv.supplier_list),
    path("supplier/<int:pk>", inv.supplier_detail),

    path("release/latest", ws.latest_release),
    path("release/<int:pk>/seen", ws.mark_release_seen),

    # ----------------------------------------------------------- audit log
    path("user-logs/", ws.user_logs),
]
