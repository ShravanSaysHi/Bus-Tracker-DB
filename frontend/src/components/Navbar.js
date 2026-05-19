import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  useTheme,
  Chip,
} from '@mui/material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import { useAuth } from '../contexts/AuthContext';

function Navbar() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.4)',
        color: theme.palette.primary.main,
        top: 0,
        zIndex: 1100,
      }}
    >
      <Container maxWidth="lg">
        <Toolbar sx={{ px: { xs: 0 }, minHeight: 70 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <DirectionsBusIcon sx={{ fontSize: 32, color: theme.palette.primary.main }} />
            <Typography
              variant="h6"
              component={RouterLink}
              to="/"
              sx={{
                fontWeight: 600,
                textDecoration: 'none',
                color: 'inherit',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              Transit Tracker
            </Typography>
          </Box>

          <Box sx={{ ml: 'auto', display: 'flex', gap: 1, alignItems: 'center' }}>
            {user ? (
              <>
                <Chip
                  icon={<PersonIcon />}
                  label={`${user.username} (${user.role})`}
                  variant="outlined"
                  color="primary"
                  sx={{ mr: 2 }}
                />

                <Button
                  color="primary"
                  component={RouterLink}
                  to="/"
                  startIcon={<DirectionsBusIcon />}
                >
                  Live Tracking
                </Button>

                {user.role === 'admin' && (
                  <Button
                    color="primary"
                    component={RouterLink}
                    to="/admin"
                    startIcon={<DashboardIcon />}
                  >
                    Admin
                  </Button>
                )}

                <Button
                  color="primary"
                  variant="outlined"
                  onClick={handleLogout}
                >
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button
                  color="primary"
                  component={RouterLink}
                  to="/login"
                >
                  Login
                </Button>
                <Button
                  color="primary"
                  variant="contained"
                  component={RouterLink}
                  to="/register"
                >
                  Register
                </Button>
              </>
            )}
          </Box>
        </Toolbar>
      </Container>
    </AppBar>
  );
}

export default Navbar; 