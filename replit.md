# Stock Recommendation System

## Project Overview
A comprehensive stock recommendation system that enables efficient item management, streamlined approval workflows, and detailed PDF report generation with enhanced ERP code tracking and visual signaling.

## Recent Changes (August 2, 2025)
- Successfully imported 3,073 items from ERP system (93% success rate)
- Added bulk import functionality with batch processing
- Created ERP-specific import interface for automatic data conversion
- Enhanced error handling for large data imports
- Added duplicate detection to prevent data conflicts
- **Branding Integration**: Added ITF Chemical logo to web header and PDF reports
- **Color Standardization**: Updated all visual elements to use official ITF orange (#F47B21)
- **PDF Layout Optimization**: Improved table alignment and text wrapping in PDF reports

## Key Technologies
- **Frontend**: React with TypeScript, Wouter for routing
- **Backend**: Express.js with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **UI**: Tailwind CSS with shadcn/ui components
- **Data Management**: TanStack Query for state management
- **Import Tools**: XLSX for Excel file processing

## Project Architecture

### Database Schema
- **Items**: Core inventory items with ERP integration
  - Code/ERP Code tracking
  - Criticality levels (baixa, media, alta, critica)  
  - Status tracking (em_uso, manutencao, inativo)
  - Quantity management (min/max)
  - Material type and usage area classification

### Key Features
1. **Item Management**
   - Individual item creation and editing
   - Bulk creation via forms
   - ERP data import (3,306+ items supported)
   - Advanced filtering and search

2. **ERP Integration**
   - Automatic data conversion from Excel files
   - Smart categorization based on item descriptions
   - Duplicate detection and prevention
   - Batch import processing (100-500 items per batch)

3. **Recommendation System**
   - PDF report generation
   - Approval workflows
   - Item selection and management

### Import Process Details
- **Source**: Excel file with 3,306 ERP items
- **Conversion**: Automatic mapping of ERP fields to system schema
- **Batch Size**: 100-500 items per batch for optimal performance
- **Success Rate**: 93% (3,073/3,306 items imported)
- **Error Handling**: Duplicate detection, validation, and logging

## User Preferences
- Language: Portuguese (Brazilian)
- Communication: Simple, everyday language avoiding technical jargon
- Import Strategy: Batch processing with error tolerance
- Data Integrity: Prefer authentic ERP data over synthetic data

## Development Guidelines
- Follow fullstack_js development patterns
- Use PostgreSQL database with proper migrations
- Implement proper error handling and validation
- Maintain responsive UI with loading states
- Document major architectural changes

## Deployment Status
- Development server running on port 5000
- Database: PostgreSQL with 3,073+ items loaded
- Frontend: React SPA with routing
- Backend: Express API with bulk import endpoints