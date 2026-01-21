"""
APEX Lab Data Hybrid Batch Ingestion
=====================================
Strategy:
- Months 1-10: Use existing batch ingestion (already in progress)
- After month 10: Optimize Elasticsearch index
- Months 11-72: Use streaming parallel ingestion

This provides best of both worlds:
- Let current working process complete first batch
- Apply index optimizations after initial data load
- Use fault-tolerant streaming for remaining data
"""

import subprocess
import logging
from datetime import datetime
from dateutil.relativedelta import relativedelta
import time
import sys

# ============================================================
# CONFIGURATION
# ============================================================

PHASE1_END_MONTH = 10  # Complete first 10 months with batch method
STREAMING_SCRIPT = "ingest_apex_streaming.py"
INDEX_NAME = "apex_lab_results_v1"

# ============================================================
# LOGGING SETUP
# ============================================================

log_filename = f'apex_hybrid_batch_{datetime.now().strftime("%Y%m%d_%H%M%S")}.log'
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(log_filename),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ============================================================
# HELPER FUNCTIONS
# ============================================================

def generate_month_range(start_year, start_month, end_year, end_month):
    """Generate list of (year, month) tuples for the date range"""
    months = []
    current = datetime(start_year, start_month, 1)
    end = datetime(end_year, end_month, 1)
    
    while current <= end:
        months.append((current.year, current.month))
        current += relativedelta(months=1)
    
    return months


def run_streaming_ingestion(year, month):
    """Run the streaming ingestion script for a specific month"""
    logger.info("")
    logger.info("=" * 80)
    logger.info(f"Starting STREAMING ingestion for {year}-{month:02d}")
    logger.info("=" * 80)
    
    cmd = [
        "python",
        STREAMING_SCRIPT,
        "--year", str(year),
        "--month", str(month)
    ]
    
    try:
        result = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding='utf-8',
            errors='replace'
        )
        
        logger.info(result.stdout)
        
        if result.returncode == 0:
            logger.info(f"Completed ingestion for {year}-{month:02d}")
            return True, result.stdout
        else:
            logger.error(f"Failed ingestion for {year}-{month:02d}")
            logger.error(result.stderr)
            return False, result.stderr
            
    except Exception as e:
        logger.error(f"Unexpected error running streaming ingestion: {str(e)}")
        return False, str(e)


def optimize_index():
    """
    Optimize Elasticsearch index after initial data load
    This should be run after first 10 months are ingested
    """
    logger.info("")
    logger.info("=" * 80)
    logger.info("OPTIMIZING ELASTICSEARCH INDEX")
    logger.info("=" * 80)
    
    optimizations = [
        {
            "name": "Force Merge Segments",
            "description": "Reduce number of segments for better search performance",
            "command": f'curl -X POST "https://172.17.88.216:9200/{INDEX_NAME}/_forcemerge?max_num_segments=1" -u elastic:UCEpPvPbuUrm*SjP2+4U -k'
        },
        {
            "name": "Refresh Index",
            "description": "Make all recent changes searchable",
            "command": f'curl -X POST "https://172.17.88.216:9200/{INDEX_NAME}/_refresh" -u elastic:UCEpPvPbuUrm*SjP2+4U -k'
        },
        {
            "name": "Clear Cache",
            "description": "Clear field data and query cache",
            "command": f'curl -X POST "https://172.17.88.216:9200/{INDEX_NAME}/_cache/clear" -u elastic:UCEpPvPbuUrm*SjP2+4U -k'
        }
    ]
    
    logger.info("This will perform the following optimizations:")
    for opt in optimizations:
        logger.info(f"  - {opt['name']}: {opt['description']}")
    logger.info("")
    logger.info("Note: These commands should be run manually via PowerShell:")
    logger.info("")
    
    for opt in optimizations:
        logger.info(f"# {opt['name']}")
        logger.info(opt['command'])
        logger.info("")
    
    logger.info("=" * 80)


def main(start_year, start_month, end_year, end_month, resume_from_month=11):
    """
    Main execution for hybrid batch ingestion
    
    Args:
        start_year: Starting year
        start_month: Starting month
        end_year: Ending year
        end_month: Ending month
        resume_from_month: Which month to start from (default 11 for Phase 2)
    """
    overall_start = datetime.now()
    
    logger.info("")
    logger.info("=" * 80)
    logger.info("APEX LAB DATA - HYBRID BATCH INGESTION (PHASE 2)")
    logger.info("=" * 80)
    logger.info(f"Start Date: {start_year}-{start_month:02d}")
    logger.info(f"End Date:   {end_year}-{end_month:02d}")
    logger.info(f"Resuming from month: {resume_from_month}")
    logger.info(f"Target Index: {INDEX_NAME}")
    logger.info(f"Started at: {overall_start.strftime('%Y-%m-%d %H:%M:%S')}")
    logger.info("=" * 80)
    
    # Generate list of all months
    all_months = generate_month_range(start_year, start_month, end_year, end_month)
    
    # Filter to only process from resume_from_month onwards
    months_to_process = all_months[resume_from_month - 1:]
    total_months = len(months_to_process)
    
    logger.info(f"Phase 1 (Months 1-{PHASE1_END_MONTH}): Batch ingestion (already completed)")
    logger.info(f"Phase 2 (Months {resume_from_month}-{len(all_months)}): Streaming ingestion ({total_months} months)")
    logger.info("")
    
    if resume_from_month == 11:
        logger.info("IMPORTANT: Before starting Phase 2, optimize the index after Phase 1")
        logger.info("Run the index optimization commands shown below:")
        logger.info("")
        optimize_index()
        
        # Wait for user confirmation
        logger.info("")
        logger.info("=" * 80)
        logger.info("ACTION REQUIRED: Please optimize the index before continuing")
        logger.info("=" * 80)
        logger.info("")
        logger.info("After running the optimization commands, press Enter to continue...")
        logger.info("Or press Ctrl+C to exit and run optimizations first")
        logger.info("")
        
        try:
            input()  # Wait for user to press Enter
        except KeyboardInterrupt:
            logger.info("")
            logger.info("Interrupted by user. Please run optimizations and restart.")
            return 1
    
    # Track progress
    successful_months = []
    failed_months = []
    
    logger.info("")
    logger.info("=" * 80)
    logger.info("STARTING PHASE 2: STREAMING INGESTION")
    logger.info("=" * 80)
    logger.info("")
    
    # Process each month with streaming ingestion
    for idx, (year, month) in enumerate(months_to_process, 1):
        logger.info(f"[{idx}/{total_months}] Processing {year}-{month:02d}...")
        
        success, output = run_streaming_ingestion(year, month)
        
        if success:
            successful_months.append((year, month))
            logger.info(f"Progress: {idx}/{total_months} months completed ({idx/total_months*100:.1f}%)")
        else:
            failed_months.append((year, month))
            logger.warning(f"Month {year}-{month:02d} failed, continuing with next month...")
        
        logger.info("")
    
    overall_end = datetime.now()
    duration = (overall_end - overall_start).total_seconds()
    
    # Final summary
    logger.info("")
    logger.info("=" * 80)
    logger.info("PHASE 2 BATCH INGESTION SUMMARY")
    logger.info("=" * 80)
    logger.info(f"Date Range:       {start_year}-{resume_from_month:02d} to {end_year}-{end_month:02d}")
    logger.info(f"Total Months:     {total_months}")
    logger.info(f"Successful:       {len(successful_months)}")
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
        logger.warning(f"Phase 2 batch ingestion completed with {len(failed_months)} failures")
        return 1
    else:
        logger.info("All months in Phase 2 ingested successfully!")
        return 0


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='APEX Lab Data Hybrid Batch Ingestion (Phase 2)')
    parser.add_argument('--start-year', type=int, default=2019, help='Starting year')
    parser.add_argument('--start-month', type=int, default=1, help='Starting month (1-12)')
    parser.add_argument('--end-year', type=int, default=2024, help='Ending year')
    parser.add_argument('--end-month', type=int, default=12, help='Ending month (1-12)')
    parser.add_argument('--resume-from', type=int, default=11, 
                       help='Resume from this month number (default: 11 for Phase 2)')
    
    args = parser.parse_args()
    
    exit_code = main(
        args.start_year,
        args.start_month,
        args.end_year,
        args.end_month,
        args.resume_from
    )
    
    sys.exit(exit_code)
