SELECT DISTINCT ON (
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult"
)
    srh."PatientCode" AS uhid,
    srh."PatientName" AS patient_name,
    CASE 
        WHEN srh."PatientCaseTypeACode" = 'PATIENTCASEIPD' THEN 'IP'
        WHEN srh."PatientCaseTypeACode" = 'PATIENTCASEOPD' THEN 'OP'
        ELSE NULL
    END AS episode_type,
    srh."PatientAge" AS age,
    CASE
        WHEN srh."GenderACode" = 'GENDERMALE' THEN 'Male'
        WHEN srh."GenderACode" = 'GENDERFEMALE' THEN 'Female'
        ELSE NULL
    END AS sex,
    pa."PersonAddress2" AS p_city,
    pa."PersonAddress3" AS p_state,
    ph."LocalMobile" AS mobileno,
    srh."ServiceRqstNumber" AS bill_no,
    srh."ServiceRqstDate" AS billed_datetime,
    sh."ServiceCode" AS service_id,
    sh."ServiceName" AS service_name,
    NULL::VARCHAR AS department_id,
    NULL::VARCHAR AS department_name,
    NULL::VARCHAR AS item_id,
    NULL::VARCHAR AS item_name,
    lph."LabParamCode" AS parameter_id,
    lph."LabParamName" AS parameter_name,
    srh."DoctorCode" AS doctor_name,
    lrr."LabParamFinalResult" AS result,
    lrr."AnalytePrimaryUnitACode" AS unit_name,
    lrr."LabResultDate" AS resultdatetime,
    lrr."RefRangeLimitInText" AS referencerange,
    lrr."LabParamHLFlagACode" AS normal,
    srh."ServiceRqstGrossAmt" AS bill_amount,
    NULL::BOOLEAN AS cancelled
FROM "Apex_ServiceRqstHeader" srh
INNER JOIN "Apex_LabVisitServiceStatus" lvss
    ON srh."ServiceRqstNumber" = lvss."ServiceRqstNumber"
INNER JOIN "Apex_PersonHeader" ph
    ON srh."PatientCode" = ph."PersonCode"
INNER JOIN "Apex_ServiceHeader" sh
    ON lvss."ServiceRqstRenderServiceCode" = sh."ServiceCode"
   AND sh."IsCurrentActiveRecord" = TRUE
INNER JOIN "Apex_LabResultHeader" lrh
    ON lvss."ServiceRqstNumber" = lrh."LabRequestNumber"
INNER JOIN "Apex_LabReportResult" lrr
    ON lrh."LabResultNumber" = lrr."LabResultNumber"
   AND lvss."ServiceOrderNumber" = lrr."ServiceOrderNumber"
   AND lvss."ServiceRqstNumber" = lrr."ServiceRqstNumber"
LEFT JOIN "Apex_LabParamHeader" lph
    ON lrr."LabParamCode" = lph."LabParamCode"
LEFT JOIN "apex_personaddress" pa
    ON srh."PatientCode" = pa."PersonCode"
WHERE srh."ServiceRqstDate" >= '2019-12-01 00:00:00'
  AND srh."ServiceRqstDate" < '2020-01-01 00:00:00'
ORDER BY 
    srh."PatientCode",
    srh."ServiceRqstNumber",
    sh."ServiceCode",
    lrr."LabParamCode",
    lrr."LabParamFinalResult";