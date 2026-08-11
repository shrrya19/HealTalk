// middleware/auth.js - Update the authMiddleware function
const authMiddleware = (req, res, next) => {
  // Get token from header
  let token;
  
  // Check Authorization header (case-insensitive)
  const authHeader = req.headers.authorization || req.headers.Authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }
  
  // Also check token in query string (for testing)
  if (!token && req.query.token) {
    token = req.query.token;
  }
  
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      error: 'No token, authorization denied' 
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(
      token, 
      process.env.JWT_SECRET || 'your-secret-key-change-this'
    );
    
    // Check if user exists in database
    db.query(
      `SELECT u.*, r.role_name as role
       FROM users u
       LEFT JOIN user_roles ur ON u.user_id = ur.user_id
       LEFT JOIN roles r ON ur.role_id = r.role_id
       WHERE u.user_id = ?`,
      [decoded.userId],
      (err, results) => {
        if (err) {
          console.error('Database error in auth middleware:', err);
          return res.status(500).json({ 
            success: false, 
            error: 'Database error' 
          });
        }
        
        if (results.length === 0) {
          return res.status(401).json({ 
            success: false, 
            error: 'User not found' 
          });
        }
        
        const user = results[0];
        
        // Add user info to request object
        req.user = {
          id: user.user_id,
          name: user.name,
          email: user.email,
          role: user.role || 'user',
          ...decoded
        };
        
        console.log('User authenticated:', { 
          id: req.user.id, 
          name: req.user.name, 
          role: req.user.role 
        });
        
        next();
      }
    );
  } catch (err) {
    console.error('Token verification error:', err.message);
    
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        success: false, 
        error: 'Token has expired' 
      });
    }
    
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid token' 
      });
    }
    
    res.status(401).json({ 
      success: false, 
      error: 'Token is not valid' 
    });
  }
};