import express from 'express';
import pool from '../config/database.js';

const router = express.Router();

/**
 * GET /api/entries
 * Fetch all dyeing entries
 */
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        lab_number as "labNumber",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks,
        COALESCE(editable, false) as editable,
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM dyeing_entries
      ORDER BY entry_date DESC, created_at DESC`
    );

    res.json({
      success: true,
      count: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching entries:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch entries',
      error: error.message
    });
  }
});

/**
 * PATCH /api/entries/:id/toggle-edit
 * Toggle edit permission for an entry (admin only)
 * NOTE: This route must come before /:id to avoid route conflicts
 */
router.patch('/:id/toggle-edit', async (req, res) => {
  try {
    const { id } = req.params;
    const { editable } = req.body;

    if (typeof editable !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'editable must be a boolean value'
      });
    }

    const result = await pool.query(
      `UPDATE dyeing_entries 
       SET editable = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING 
         id,
         entry_date::text as date,
         machine,
         color,
         customer,
         dc_no as "dcNo",
         lab_number as "labNumber",
         weight,
         loading_time as "loadingTime",
         unloading_time as "unloadingTime",
         total_hours as "totalHours",
         process,
         remarks,
         COALESCE(editable, false) as editable,
         created_at as "createdAt",
         updated_at as "updatedAt"`,
      [editable, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entry not found'
      });
    }

    res.json({
      success: true,
      message: 'Edit permission updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error toggling edit permission:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      hint: error.hint
    });
    
    // Check if the error is due to missing column
    if (error.message && (
      error.message.includes('column "editable" does not exist') ||
      error.message.includes('column editable does not exist') ||
      error.code === '42703'
    )) {
      return res.status(500).json({
        success: false,
        message: 'Database migration required. Please run migration 006_add_editable_column.sql to add the editable column.',
        error: error.message,
        hint: 'Run: node migrations/migrate.js or node scripts/run_single_migration.js 006_add_editable_column.sql'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Failed to toggle edit permission',
      error: error.message,
      code: error.code
    });
  }
});

/**
 * GET /api/entries/:id
 * Fetch a single entry by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id} = req.params;
    const result = await pool.query(
      `SELECT 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        lab_number as "labNumber",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks,
        COALESCE(editable, false) as editable,
        created_at as "createdAt",
        updated_at as "updatedAt"
      FROM dyeing_entries
      WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entry not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error fetching entry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch entry',
      error: error.message
    });
  }
});

/**
 * POST /api/entries
 * Create a new dyeing entry
 */
router.post('/', async (req, res) => {
  try {
    const {
      date,
      machine,
      color,
      customer,
      dcNo,
      labNumber,
      weight,
      loadingTime,
      unloadingTime,
      totalHours,
      process,
      remarks
    } = req.body;

    // Validation
    if (!date || !machine || !color || !customer || !dcNo || !weight || 
        !loadingTime || !unloadingTime || !totalHours || !process) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided'
      });
    }

    // Ensure date is in YYYY-MM-DD format without timezone
    const dateOnly = date.split('T')[0];

    const result = await pool.query(
      `INSERT INTO dyeing_entries (
        entry_date, machine, color, customer, dc_no, lab_number, weight,
        loading_time, unloading_time, total_hours, process, remarks, editable
      ) VALUES ($1::date, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        lab_number as "labNumber",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks,
        COALESCE(editable, false) as editable,
        created_at as "createdAt",
        updated_at as "updatedAt"`,
      [dateOnly, machine, color, customer, dcNo, labNumber || null, weight, loadingTime, 
       unloadingTime, totalHours, process, remarks || null, false]
    );

    res.status(201).json({
      success: true,
      message: 'Entry created successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating entry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create entry',
      error: error.message
    });
  }
});

/**
 * PUT /api/entries/:id
 * Update an existing entry
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      date,
      machine,
      color,
      customer,
      dcNo,
      labNumber,
      weight,
      loadingTime,
      unloadingTime,
      totalHours,
      process,
      remarks
    } = req.body;

    // Ensure date is in YYYY-MM-DD format without timezone
    const dateOnly = date.split('T')[0];

    const result = await pool.query(
      `UPDATE dyeing_entries SET
        entry_date = $1::date,
        machine = $2,
        color = $3,
        customer = $4,
        dc_no = $5,
        lab_number = $6,
        weight = $7,
        loading_time = $8,
        unloading_time = $9,
        total_hours = $10,
        process = $11,
        remarks = $12,
        editable = false,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $13
      RETURNING 
        id,
        entry_date::text as date,
        machine,
        color,
        customer,
        dc_no as "dcNo",
        lab_number as "labNumber",
        weight,
        loading_time as "loadingTime",
        unloading_time as "unloadingTime",
        total_hours as "totalHours",
        process,
        remarks,
        editable,
        created_at as "createdAt",
        updated_at as "updatedAt"`,
      [dateOnly, machine, color, customer, dcNo, labNumber || null, weight, loadingTime,
       unloadingTime, totalHours, process, remarks || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entry not found'
      });
    }

    res.json({
      success: true,
      message: 'Entry updated successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error updating entry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update entry',
      error: error.message
    });
  }
});

/**
 * DELETE /api/entries/:id
 * Delete an entry
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM dyeing_entries WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Entry not found'
      });
    }

    res.json({
      success: true,
      message: 'Entry deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting entry:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete entry',
      error: error.message
    });
  }
});

export default router;

