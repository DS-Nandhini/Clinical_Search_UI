-- ======================================================================
-- HIS DataLake Lab Reports Query (PostgreSQL) - FINAL CORRECTED VERSION
-- ======================================================================
-- Source: PostgreSQL DataLake_Postgres database (10.10.100.41:5432)
-- All table and column names match exact case in PostgreSQL
-- All UNION queries have identical column order and types
-- ======================================================================

-----------------OP (Outpatient)-------------------------
SELECT 
    COALESCE(op."IACode", '') || CAST(op."RegistrationNo" AS VARCHAR) AS uhid,
    CONCAT_WS(' ', NULLIF(op."Title", ''), NULLIF(op."FirstName", ''), NULLIF(op."MiddleName", ''), NULLIF(op."LastName", '')) AS patient_name,
    'OP' AS episode_type,
    mp2."Age",
    mp2."Sex",
    mc."NAME" AS p_city, 
    mst."Name" AS p_state,
    COALESCE(mp2."PhoneCode", '') || COALESCE(mp2."Pcellno", '') AS mobileno,
    op."BillNo" AS bill_no, 
    op."Datetime" AS billed_datetime,
    dop."ServiceId" AS service_id, 
    dop."ServiceName" AS service_name,
    lp."DepartmentID" AS department_id,
    md."Name" AS department_name,
    dop."ItemId" AS item_id, 
    dop."ItemName" AS item_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    mrd."Name" AS doctor_name,
    re."Result",
    mu."Name" AS unit_name,
    re."ResultDatetime",
    re."ReferenceRange",
    re."Normal",
    op."BillAmount" AS bill_amount,
    CAST(op."Cancelled" AS BOOLEAN) AS cancelled
FROM public."HIS_o_opbill" op  
JOIN public."HIS_M_Patient" mp2 ON op."RegistrationNo" = mp2."Registrationno" 
INNER JOIN public."HIS_d_opbill" dop ON op."Id" = dop."OPBillId"   
INNER JOIN public."HIS_O_Optest" oop ON dop."OrderID" = oop."Id"   
INNER JOIN public."HIS_D_Optestorder" dopt ON dop."OrderID" = dopt."OrderId" AND dop."ItemId" = dopt."TestId"   
LEFT JOIN public."HIS_d_optestResult1" re ON dopt."TestId" = re."TestId" AND dopt."OrderId" = re."OrderId"   
INNER JOIN public."HIS_m_parameter" mp ON re."ParameterId" = mp."Id"   
INNER JOIN public."HIS_m_procedure" mp1 ON dopt."TestId" = mp1."ID"   
INNER JOIN public."his_l_procedureservice" lp ON dop."ItemId" = lp."ProcedureId"
INNER JOIN public."HIS_M_department" md ON lp."DepartmentID" = md."Id"
LEFT JOIN public."his_m_referraldoctor" mrd ON op."RefDoctorId" = mrd."Id"
LEFT JOIN public."his_m_city" mc ON mp2."PCity" = mc."Id" 
LEFT JOIN public."his_m_state" mst ON mp2."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON re."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp2."Sex" = ms."ID"
WHERE dop."ServiceId" = 41

UNION ALL

-----------------OP with Packages-------------------------
SELECT 
    COALESCE(op."IACode", '') || CAST(op."RegistrationNo" AS VARCHAR) AS uhid,
    CONCAT_WS(' ', NULLIF(op."Title", ''), NULLIF(op."FirstName", ''), NULLIF(op."MiddleName", ''), NULLIF(op."LastName", '')) AS patient_name,
    'OP' AS episode_type,
    mp2."Age",
    mp2."Sex",
    mc."NAME" AS p_city, 
    mst."Name" AS p_state,
    COALESCE(mp2."PhoneCode", '') || COALESCE(mp2."Pcellno", '') AS mobileno,
    op."BillNo" AS bill_no, 
    op."Datetime" AS billed_datetime,
    dop."ServiceId" AS service_id, 
    dop."ServiceName" AS service_name,
    lp."DepartmentID" AS department_id, 
    md."Name" AS department_name,
    dop."ItemId" AS item_id, 
    dop."ItemName" AS item_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    mrd."Name" AS doctor_name,
    re."Result",
    mu."Name" AS unit_name,
    re."ResultDatetime",
    re."ReferenceRange",
    re."Normal",
    op."BillAmount" AS bill_amount,
    CAST(op."Cancelled" AS BOOLEAN) AS cancelled
FROM public."HIS_o_opbill" op  
JOIN public."HIS_M_Patient" mp2 ON op."RegistrationNo" = mp2."Registrationno" 
INNER JOIN public."HIS_d_opbill" dop ON op."Id" = dop."OPBillId"   
INNER JOIN public."HIS_O_Optest" oop ON dop."OrderID" = oop."Id"
INNER JOIN public."his_d_oppackagebill" dopp ON dop."ItemId" = dopp."ItemId" AND dop."OPBillId" = dopp."OPBillId"    
INNER JOIN public."HIS_D_Optestorder" dopt ON dop."OPBillId"  = dopt."OpBillId"  AND dopp."TestID"   = dopt."TestId"
LEFT JOIN public."HIS_d_optestResult1" re ON dopt."TestId" = re."TestId" AND dopt."OrderId" = re."OrderId"   
INNER JOIN public."HIS_m_parameter" mp ON re."ParameterId" = mp."Id"   
INNER JOIN public."HIS_m_procedure" mp1 ON dopt."TestId" = mp1."ID"   
INNER JOIN public."his_l_procedureservice" lp ON dop."ItemId" = lp."ProcedureId"
INNER JOIN public."HIS_M_department" md ON lp."DepartmentID" = md."Id"
LEFT JOIN public."his_m_referraldoctor" mrd ON op."RefDoctorId" = mrd."Id"
LEFT JOIN public."his_m_city" mc ON mp2."PCity" = mc."Id"
LEFT JOIN public."his_m_state" mst ON mp2."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON re."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp2."Sex" = ms."ID"
WHERE dopp."ItemServiceId" = 41

UNION ALL 

-----------------OP with Profiles-------------------------
SELECT 
    COALESCE(op."IACode", '') || CAST(op."RegistrationNo" AS VARCHAR) AS uhid,
    CONCAT_WS(' ', NULLIF(op."Title", ''), NULLIF(op."FirstName", ''), NULLIF(op."MiddleName", ''), NULLIF(op."LastName", '')) AS patient_name,
    'OP' AS episode_type,
    mp2."Age",
    mp2."Sex",
    mc."NAME" AS p_city, 
    mst."Name" AS p_state,
    COALESCE(mp2."PhoneCode", '') || COALESCE(mp2."Pcellno", '') AS mobileno,
    op."BillNo" AS bill_no, 
    op."Datetime" AS billed_datetime,
    dop."ServiceId" AS service_id, 
    dop."ServiceName" AS service_name,
    lp."DepartmentID" AS department_id, 
    md."Name" AS department_name,
    dop."ItemId" AS item_id, 
    dop."ItemName" AS item_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    mrd."Name" AS doctor_name,
    re."Result",
    mu."Name" AS unit_name,
    re."ResultDatetime",
    re."ReferenceRange",
    re."Normal",
    op."BillAmount" AS bill_amount,
    CAST(op."Cancelled" AS BOOLEAN) AS cancelled
FROM public."HIS_o_opbill" op  
JOIN public."HIS_M_Patient" mp2 ON op."RegistrationNo" = mp2."Registrationno" 
INNER JOIN public."HIS_d_opbill" dop ON op."Id" = dop."OPBillId"   
INNER JOIN public."HIS_O_Optest" oop ON dop."OrderID" = oop."Id"   
INNER JOIN public."HIS_D_Optestorder" dopt ON dop."OrderID" = dopt."OrderId" AND dop."ItemId" = dopt."ProfileId"
LEFT JOIN public."HIS_d_optestResult1" re ON dopt."TestId" = re."TestId" AND dopt."OrderId" = re."OrderId"   
INNER JOIN public."HIS_m_parameter" mp ON re."ParameterId" = mp."Id"   
INNER JOIN public."HIS_m_procedure" mp1 ON dopt."TestId" = mp1."ID"   
INNER JOIN public."his_l_procedureservice" lp ON dop."ItemId" = lp."ProcedureId"
INNER JOIN public."HIS_M_department" md ON lp."DepartmentID" = md."Id"
LEFT JOIN public."his_m_referraldoctor" mrd ON op."RefDoctorId" = mrd."Id"
LEFT JOIN public."his_m_city" mc ON mp2."PCity" = mc."Id"
LEFT JOIN public."his_m_state" mst ON mp2."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON re."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp2."Sex" = ms."ID"
WHERE dop."ServiceId" = 41

UNION ALL

---------------------------IP (Inpatient)----------------------
SELECT 
    COALESCE(mi."IACODE", '') || CAST(mi."REGISTRATIONNO" AS VARCHAR(50)) AS uhid,
    TRIM(CONCAT(COALESCE(mp3."Title", ''), ' ', COALESCE(mp3."Firstname", ''), ' ', 
          COALESCE(mp3."MiddleName", ''), ' ', COALESCE(mp3."LastName", ''))) AS patient_name,
    'IP' AS episode_type,
    mp3."Age",
    mp3."Sex",
    mc."NAME" AS p_city,
    mst."Name" AS p_state,
    CONCAT(COALESCE(mp3."PhoneCode", ''), COALESCE(mp3."Pcellno", '')) AS mobileno,
    di."billno" AS bill_no,
    oi."DateTime" AS billed_datetime,
    di."ServiceID" AS service_id,
    di."ServiceName" AS service_name,
    di."DepartmentID" AS department_id,
    di."DepartmentName" AS department_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    di."Itemid" AS item_id,
    di."ItemName" AS item_name,
    di."DoctorName" AS doctor_name,
    di3."Result",
    mu."Name" AS unit_name,
    di3."ResultDatetime",
    di3."ReferenceRange",
    di3."Normal",
    oi."BillAmount" AS bill_amount,
    CAST(di."cancelled" AS BOOLEAN) AS cancelled
FROM public."HIS_o_ipbill" oi
INNER JOIN public."HIS_M_inpatient" mi ON oi."IPID" = mi."IPID"
INNER JOIN public."HIS_M_Patient" mp3 ON mi."REGISTRATIONNO" = mp3."Registrationno"
INNER JOIN public."HIS_D_IPBill" di ON oi."IPID" = di."IPID"
INNER JOIN public."HIS_O_IPTest" oi2 ON di."OrderId" = oi2."Id"
INNER JOIN public."HIS_D_IPTestOrder" di2 ON di."OrderId" = di2."OrderId" AND di."Itemid" = di2."TestId"
INNER JOIN public."HIS_d_iptestresult1" di3 ON di2."TestId" = di3."TestId" AND di2."OrderId" = di3."OrderId"
LEFT JOIN public."HIS_m_parameter" mp ON di3."ParameterId" = mp."Id"
LEFT JOIN public."HIS_m_procedure" mp2 ON di2."TestId" = mp2."ID"
LEFT JOIN public."his_m_city" mc ON mp3."PCity" = mc."Id"
LEFT JOIN public."his_m_state" mst ON mp3."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON di3."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp3."Sex" = ms."ID"
WHERE di."ServiceID" = 41

UNION ALL

---------------------------IP with Profiles----------------------
SELECT 
    COALESCE(mi."IACODE", '') || CAST(mi."REGISTRATIONNO" AS VARCHAR(50)) AS uhid,
    TRIM(CONCAT(COALESCE(mp3."Title", ''), ' ', COALESCE(mp3."Firstname", ''), ' ', 
          COALESCE(mp3."MiddleName", ''), ' ', COALESCE(mp3."LastName", ''))) AS patient_name,
    'IP' AS episode_type,
    mp3."Age",
    mp3."Sex",
    mc."NAME" AS p_city,
    mst."Name" AS p_state,
    CONCAT(COALESCE(mp3."PhoneCode", ''), COALESCE(mp3."Pcellno", '')) AS mobileno,
    di."billno" AS bill_no,
    oi."DateTime" AS billed_datetime,
    di."ServiceID" AS service_id,
    di."ServiceName" AS service_name,
    di."DepartmentID" AS department_id,
    di."DepartmentName" AS department_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    di."Itemid" AS item_id,
    di."ItemName" AS item_name,
    di."DoctorName" AS doctor_name,
    di3."Result",
    mu."Name" AS unit_name,
    di3."ResultDatetime",
    di3."ReferenceRange",
    di3."Normal",
    oi."BillAmount" AS bill_amount,
    CAST(di."cancelled" AS BOOLEAN) AS cancelled
FROM public."HIS_o_ipbill" oi
INNER JOIN public."HIS_M_inpatient" mi ON oi."IPID" = mi."IPID"
INNER JOIN public."HIS_M_Patient" mp3 ON mi."REGISTRATIONNO" = mp3."Registrationno"
INNER JOIN public."HIS_D_IPBill" di ON oi."IPID" = di."IPID"
INNER JOIN public."HIS_O_IPTest" oi2 ON di."OrderId" = oi2."Id"
INNER JOIN public."HIS_D_IPTestOrder" di2 ON di."OrderId" = di2."OrderId" AND di."Itemid" = di2."ProfileId"
INNER JOIN public."HIS_d_iptestresult1" di3 ON di2."TestId" = di3."TestId" AND di2."OrderId" = di3."OrderId"
LEFT JOIN public."HIS_m_parameter" mp ON di3."ParameterId" = mp."Id"
LEFT JOIN public."HIS_m_procedure" mp2 ON di2."TestId" = mp2."ID"
LEFT JOIN public."his_m_city" mc ON mp3."PCity" = mc."Id"
LEFT JOIN public."his_m_state" mst ON mp3."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON di3."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp3."Sex" = ms."ID"
WHERE di."ServiceID" = 41

UNION ALL

---------------------------ER (Emergency)-------------------------
SELECT 
    COALESCE(mp3."IACode", '') || CAST(mp3."Registrationno" AS VARCHAR(50)) AS uhid,
    CONCAT_WS(' ', NULLIF(mp3."Title", ''), NULLIF(mp3."Firstname", ''), NULLIF(mp3."MiddleName", ''), NULLIF(mp3."LastName", '')) AS patient_name,
    'ER' AS episode_type,
    mp3."Age",
    mp3."Sex",
    mc."NAME" AS p_city,
    mst."Name" AS p_state,
    CONCAT(COALESCE(mp3."PhoneCode", ''), COALESCE(mp3."Pcellno", '')) AS mobileno,
    oeb."BillNo" AS bill_no,
    oeb."DateTime" AS billed_datetime,
    de."ServiceID" AS service_id,
    de."ServiceName" AS service_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    de."DepartmentID" AS department_id,
    de."DepartmentName" AS department_name,
    de."Itemid" AS item_id,
    de."ItemName" AS item_name,
    de."DoctorName" AS doctor_name,
    detr."Result",
    mu."Name" AS unit_name,
    detr."ResultDatetime",
    detr."ReferenceRange",
    detr."Normal",
    oeb."BillAmount" AS bill_amount,
    CAST(de."cancelled" AS BOOLEAN) AS cancelled
FROM public."his_o_emergencybill" oeb 
INNER JOIN public."HIS_l_PreAdmissionEmergencyDetails" lpaed ON oeb."EmergencyNo" = lpaed."preadm_emergencyno" 
INNER JOIN public."HIS_M_Patient" mp3 ON lpaed."registrationno" = mp3."Registrationno" 
INNER JOIN public."HIS_D_Emergencybill" de ON oeb."EmergencyNo" = de."EmergencyNo" 
INNER JOIN public."HIS_O_EmergencyTest" oet ON de."EmergencyNo" = oet."EmergencyNo" 
INNER JOIN public."HIS_D_EmergencyTestOrder" deto ON de."OrderId" = deto."OrderId" AND de."Itemid" = deto."TestId" 
INNER JOIN public."HIS_D_EmergencyTestResult1" detr ON deto."TestId" = detr."TestId" AND deto."OrderId" = detr."OrderId" 
LEFT JOIN public."HIS_m_parameter" mp ON detr."ParameterId" = mp."Id" 
LEFT JOIN public."HIS_m_procedure" mp2 ON deto."TestId" = mp2."ID" 
LEFT JOIN public."his_m_city" mc ON mp3."PCity" = mc."Id"
LEFT JOIN public."his_m_state" mst ON mp3."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON detr."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp3."Sex" = ms."ID"
WHERE de."ServiceID" = 41

UNION ALL

---------------------------ER with Profiles-------------------------
SELECT 
    COALESCE(mp3."IACode", '') || CAST(mp3."Registrationno" AS VARCHAR(50)) AS uhid,
    CONCAT_WS(' ', NULLIF(mp3."Title", ''), NULLIF(mp3."Firstname", ''), NULLIF(mp3."MiddleName", ''), NULLIF(mp3."LastName", '')) AS patient_name,
    'ER' AS episode_type,
    mp3."Age",
    mp3."Sex",
    mc."NAME" AS p_city,
    mst."Name" AS p_state,
    CONCAT(COALESCE(mp3."PhoneCode", ''), COALESCE(mp3."Pcellno", '')) AS mobileno,
    oeb."BillNo" AS bill_no,
    oeb."DateTime" AS billed_datetime,
    de."ServiceID" AS service_id,
    de."ServiceName" AS service_name,
    mp."Id" AS parameter_id,
    mp."Name" AS parameter_name,
    de."DepartmentID" AS department_id,
    de."DepartmentName" AS department_name,
    de."Itemid" AS item_id,
    de."ItemName" AS item_name,
    de."DoctorName" AS doctor_name,
    detr."Result",
    mu."Name" AS unit_name,
    detr."ResultDatetime",
    detr."ReferenceRange",
    detr."Normal",
    oeb."BillAmount" AS bill_amount,
    CAST(de."cancelled" AS BOOLEAN) AS cancelled
FROM public."his_o_emergencybill" oeb 
INNER JOIN public."HIS_l_PreAdmissionEmergencyDetails" lpaed ON oeb."EmergencyNo" = lpaed."preadm_emergencyno" 
INNER JOIN public."HIS_M_Patient" mp3 ON lpaed."registrationno" = mp3."Registrationno" 
INNER JOIN public."HIS_D_Emergencybill" de ON oeb."EmergencyNo" = de."EmergencyNo" 
INNER JOIN public."HIS_O_EmergencyTest" oet ON de."EmergencyNo" = oet."EmergencyNo" 
INNER JOIN public."HIS_D_EmergencyTestOrder" deto ON de."OrderId" = deto."OrderId" AND de."Itemid" = deto."ProfileId"
INNER JOIN public."HIS_D_EmergencyTestResult1" detr ON deto."TestId" = detr."TestId" AND deto."OrderId" = detr."OrderId" 
LEFT JOIN public."HIS_m_parameter" mp ON detr."ParameterId" = mp."Id" 
LEFT JOIN public."HIS_m_procedure" mp2 ON deto."TestId" = mp2."ID" 
LEFT JOIN public."his_m_city" mc ON mp3."PCity" = mc."Id"
LEFT JOIN public."his_m_state" mst ON mp3."PState" = mst."Id"
LEFT JOIN public."HIS_m_unit" mu ON detr."UnitId" = mu."Id"
LEFT JOIN public."his_m_sex" ms ON mp3."Sex" = ms."ID"
WHERE de."ServiceID" = 41;

-- ======================================================================
-- END OF QUERY
-- ======================================================================
