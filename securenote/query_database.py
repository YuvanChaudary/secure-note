#!/usr/bin/env python3
"""Query SecureNote database and display tables."""

import sqlite3
import os

# Database path
db_path = os.path.join(os.path.dirname(__file__), 'backend', 'data', 'securenote.db')

print(f"Connecting to: {db_path}")
print(f"Database exists: {os.path.exists(db_path)}")
print("-" * 60)

try:
    # Connect to database
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()
    
    # Get all tables
    c.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = c.fetchall()
    
    print("\n✓ Database connected successfully!")
    print(f"\nTables in database: {[t[0] for t in tables]}")
    
    # Display each table
    for table in tables:
        table_name = table[0]
        print(f"\n{'='*60}")
        print(f"TABLE: {table_name}")
        print('='*60)
        
        # Get table schema
        c.execute(f"PRAGMA table_info({table_name})")
        columns = c.fetchall()
        print("Columns:", [col[1] for col in columns])
        
        # Get table data
        c.execute(f"SELECT * FROM {table_name}")
        rows = c.fetchall()
        print(f"Total rows: {len(rows)}\n")
        
        if rows:
            # Print column headers
            headers = [desc[0] for desc in c.description]
            print("|".join(f"{h:20}" for h in headers))
            print("-" * 80)
            
            # Print rows
            for row in rows[:10]:  # Show first 10 rows
                print("|".join(f"{str(v)[:20]:20}" for v in row))
            
            if len(rows) > 10:
                print(f"... and {len(rows) - 10} more rows")
    
    conn.close()
    print("\n" + "="*60)
    print("✓ Database query completed successfully!")
    print("="*60)

except Exception as e:
    print(f"\n✗ Error: {e}")
    import traceback
    traceback.print_exc()
