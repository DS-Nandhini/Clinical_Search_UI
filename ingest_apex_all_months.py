"""
Apex Lab Data - Multi-Month Batch Ingestion
===========================================

Ingest Apex data month by month for a specified date range.
Automatically loops through each month and tracks overall progress.

Usage:
    # Ingest entire year 2019
    python ingest_apex_all_months.py --start-year 2019 --start-month 1 --end-year 2019 --end-month 12
    
    # Ingest from Dec 2019 to Mar 2020
    python ingest_apex_all_months.py --start-year 2019 --start-month 12 --end-year 2020 --end-month 3
"""

import subprocess
import sys
import logging
from datetime import datetime
from dateutil.relativedelta import relativedelta
import argparse
import requests
from requests.packages.urllib3.exceptions import InsecureRequestWarning

# Disable SSL warnings
requests.packages.urllib3.disable_warnings(InsecureRequestWarning)

# Elasticsearch configuration
ES_URL = "https://172.17.88.216:9200"
ES_USER = "elastic"
ES_PASS = "UCEpPvPbuUrm*SjP2+4U"
INDEX_NAME = "apex_lab_results_v1"

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(f'apex_batch_ingestion_{datetime.now().strftime("%Y%m%d_%H%M%S")}.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)


def check_month_exists(year, month):
    """Check if data for a specific month already exists in the index"""
    try:
        # Build query to check for data in this month
        start_date = f"{year}-{month:02d}-01"
        if month == 12:
            end_date = f"{year+1}-01-01"
        else:
            end_date = f"{year}-{month+1:02d}-01"
        
        query = {
            "query": {
                "range": {
                    "billed_datetime": {
                        "gte": start_date,
                        "lt": end_date
                    }
                }
            }
        }
        
        response = requests.post(
            f"{ES_URL}/{INDEX_NAME}/_count",
            json=query,
            auth=(ES_USER, ES_PASS),
            verify=False,
            timeout=10
        )
        
        if response.status_code == 200:
            count = response.json().get('count', 0)
            return count > 0, count
        elif response.status_code == 404:
            # Index doesn't exist yet
            return False, 0
        else:
            logger.warning(f"Could not check month existence: {response.status_code}")
            return False, 0
            
    except Exception as e:
        logger.warning(f"Error checking month existence: {str(e)}")
        return False, 0


def run_monthly_ingestion(year, month):
    """Run the monthly ingestion script for a specific month"""
    logger.info(f"")
    logger.info(f"{'='*80}")
    logger.info(f"Starting ingestion for {year}-{month:02d}")
    logger.info(f"{'='*80}")
    
    try:
        # Run the monthly ingestion script
        result = subprocess.run(
            [sys.executable, 'ingest_apex_lab_monthly.py', '--year', str(year), '--month', str(month)],
            capture_output=True,
            text=True,
            check=True
        )
        
        # Log output
        logger.info(result.stdout)
        
        # Extract summary from output
        if "Successfully Indexed:" in result.stdout:
            for line in result.stdout.split('\n'):
                if 'Records Fetched:' in line or 'Successfully Indexed:' in line or 'Success Rate:' in line:
                    logger.info(f"  {line.strip()}")
        
        logger.info(f"Completed ingestion for {year}-{month:02d}")
        return True, result.stdout
        
    except subprocess.CalledProcessError as e:
        logger.error(f"Failed ingestion for {year}-{month:02d}")
        logger.error(f"   Error: {e.stderr}")
        return False, e.stderr
    except Exception as e:
        logger.error(f"Unexpected error for {year}-{month:02d}: {str(e)}")
        return False, str(e)


def generate_month_range(start_year, start_month, end_year, end_month):
    """Generate list of (year, month) tuples for the date range"""
    months = []
    current = datetime(start_year, start_month, 1)
    end = datetime(end_year, end_month, 1)
    
    while current <= end:
        months.append((current.year, current.month))
        current += relativedelta(months=1)
    
    return months


def main(start_year, start_month, end_year, end_month):
    """Main batch ingestion function"""
    
    overall_start = datetime.now()
    
    logger.info("=" * 80)
    logger.info("APEX LAB DATA - MULTI-MONTH BATCH INGESTION")
    logger.info("=" * 80)
    logger.info(f"Start Date: {start_year}-{start_month:02d}")
    logger.info(f"End Date:   {end_year}-{end_month:02d}")
    logger.info(f"Target Index: apex_lab_results_v1")
    logger.info(f"Started at: {overall_start.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info("=" * 80)
    
    # Generate list of months to process
    months_to_process = generate_month_range(start_year, start_month, end_year, end_month)
    total_months = len(months_to_process)
    
    logger.info(f"Total months to process: {total_months}")
    logger.info("")
    
    # Track results
    successful_months = []
    failed_months = []
    skipped_months = []
    
    # Process each month
    for idx, (year, month) in enumerate(months_to_process, 1):
        logger.info(f"")
        logger.info(f"[{idx}/{total_months}] Processing {year}-{month:02d}...")
        
        # Check if month already exists
        exists, doc_count = check_month_exists(year, month)
        if exists:
            logger.info(f"   SKIPPING: Month {year}-{month:02d} already has {doc_count:,} records in index")
            skipped_months.append((year, month))
            successful_months.append((year, month))  # Count as successful
            logger.info(f"")
            logger.info(f"Progress: {idx}/{total_months} months completed ({idx*100//total_months}%)")
            logger.info(f"")
            continue
        
        success, output = run_monthly_ingestion(year, month)
        
        if success:
            successful_months.append((year, month))
        else:
            failed_months.append((year, month))
        
        logger.info(f"")
        logger.info(f"Progress: {idx}/{total_months} months completed ({(idx/total_months)*100:.1f}%)")
    
    # Final summary
    overall_end = datetime.now()
    duration = (overall_end - overall_start).total_seconds()
    
    logger.info("")
    logger.info("=" * 80)
    logger.info("BATCH INGESTION SUMMARY")
    logger.info("=" * 80)
    logger.info(f"Date Range:       {start_year}-{start_month:02d} to {end_year}-{end_month:02d}")
    logger.info(f"Total Months:     {total_months}")
    logger.info(f"Successful:       {len(successful_months)}")
    logger.info(f"Skipped:          {len(skipped_months)}")
    logger.info(f"Failed:           {len(failed_months)}")
    logger.info(f"Success Rate:     {(len(successful_months)/total_months)*100:.1f}%")
    logger.info("")
    logger.info(f"Total Duration: {duration:.0f} seconds ({duration/60:.1f} minutes)")
    logger.info(f"Start Time:      {overall_start.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info(f"End Time:        {overall_end.strftime('%Y-%m-%d %H:%M:%S')}")
    
    if failed_months:
        logger.info("")
        logger.info("Failed Months:")
        for year, month in failed_months:
            logger.info(f"   - {year}-{month:02d}")
    
    logger.info("=" * 80)
    
    if failed_months:
        logger.warning(f"Batch ingestion completed with {len(failed_months)} failures")
        return 1
    else:
        logger.info("All months ingested successfully!")
        return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description='Batch ingest Apex lab data for multiple months')
    parser.add_argument('--start-year', type=int, required=True, help='Start year (e.g., 2019)')
    parser.add_argument('--start-month', type=int, required=True, help='Start month (1-12)')
    parser.add_argument('--end-year', type=int, required=True, help='End year (e.g., 2020)')
    parser.add_argument('--end-month', type=int, required=True, help='End month (1-12)')
    
    args = parser.parse_args()
    
    # Validate inputs
    if not (1 <= args.start_month <= 12):
        logger.error("❌ Start month must be between 1 and 12")
        sys.exit(1)
    
    if not (1 <= args.end_month <= 12):
        logger.error("❌ End month must be between 1 and 12")
        sys.exit(1)
    
    start_date = datetime(args.start_year, args.start_month, 1)
    end_date = datetime(args.end_year, args.end_month, 1)
    
    if start_date > end_date:
        logger.error("❌ Start date must be before or equal to end date")
        sys.exit(1)
    
    try:
        exit_code = main(args.start_year, args.start_month, args.end_year, args.end_month)
        sys.exit(exit_code)
    except KeyboardInterrupt:
        logger.warning("\n⚠️  Batch ingestion interrupted by user")
        sys.exit(1)
    except Exception as e:
        logger.error(f"❌ Fatal error: {str(e)}", exc_info=True)
        sys.exit(1)
