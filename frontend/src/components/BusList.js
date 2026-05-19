import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Box,
  Paper,
  Divider,
  useTheme,
  Alert,
  List,
  ListItem,
  ListItemText,
  Collapse,
  Button,
} from '@mui/material';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import RouteIcon from '@mui/icons-material/Route';
import axios from 'axios';

function BusList() {
  const [buses, setBuses] = useState([]);
  const [error, setError] = useState('');
  const [expandedBuses, setExpandedBuses] = useState({});
  const [routeDetails, setRouteDetails] = useState({});
  const theme = useTheme();

  useEffect(() => {
    const fetchBuses = async () => {
      try {
        const response = await axios.get('/buses');
        setBuses(response.data);
        setError('');
      } catch (error) {
        console.error('Error fetching buses:', error);
        setError('Failed to fetch buses. Please try again later.');
      }
    };

    fetchBuses();
    const interval = setInterval(fetchBuses, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchRouteDetails = async (busId) => {
    try {
      const response = await axios.get(`/buses/${busId}/routes`);
      setRouteDetails(prev => ({
        ...prev,
        [busId]: response.data
      }));
    } catch (error) {
      console.error('Error fetching route details:', error);
      setRouteDetails(prev => ({
        ...prev,
        [busId]: { error: 'Failed to fetch route details' }
      }));
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'on_time':
        return theme.palette.success.main;
      case 'delayed':
        return theme.palette.error.main;
      case 'active':
        return theme.palette.primary.main;
      case 'inactive':
        return theme.palette.grey[500];
      case 'maintenance':
        return theme.palette.warning.main;
      default:
        return theme.palette.grey[500];
    }
  };

  const toggleBusExpansion = (busId) => {
    setExpandedBuses(prev => ({
      ...prev,
      [busId]: !prev[busId]
    }));
    
    // Fetch route details when expanding
    if (!routeDetails[busId] && !expandedBuses[busId]) {
      fetchRouteDetails(busId);
    }
  };

  const formatTime = (time) => {
    if (!time) return 'Not set';
    // Handle both 24-hour and 12-hour time formats
    try {
      // If time is in 24-hour format (HH:mm)
      if (time.includes(':')) {
        const [hours, minutes] = time.split(':');
        const date = new Date();
        date.setHours(parseInt(hours, 10));
        date.setMinutes(parseInt(minutes, 10));
        return date.toLocaleTimeString([], { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        });
      }
      // If time is already a Date object or timestamp
      const date = new Date(time);
      return date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
    } catch (error) {
      console.error('Error formatting time:', error);
      return time;
    }
  };

  const renderRouteDetails = (busId) => {
    const details = routeDetails[busId];
    
    if (!details) {
      return (
        <ListItem>
          <ListItemText 
            primary="Loading route details..."
            secondary="Click to view checkpoints"
          />
        </ListItem>
      );
    }

    if (details.error) {
      return (
        <ListItem>
          <ListItemText 
            primary="Error loading route details"
            secondary={details.error}
          />
        </ListItem>
      );
    }

    if (details.length === 0) {
      return (
        <ListItem>
          <ListItemText 
            primary="No route details available"
            secondary="Add checkpoints to this bus route"
          />
        </ListItem>
      );
    }

    return details.map((checkpoint, index) => (
      <ListItem key={checkpoint.id}>
        <ListItemText
          primary={`${index + 1}. ${checkpoint.checkpoint_name}`}
          secondary={
            <>
              <Typography component="span" variant="body2" color="text.primary">
                Arrival: {formatTime(checkpoint.arrival_time)} | Departure: {formatTime(checkpoint.departure_time)}
              </Typography>
              <br />
              <Typography component="span" variant="body2" color="text.secondary">
                Distance: {checkpoint.distance_from_start} km
              </Typography>
            </>
          }
        />
      </ListItem>
    ));
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 6 }}>
      <Paper 
        elevation={0}
        className="glass-panel fade-in-up" 
        sx={{ 
          p: { xs: 3, md: 5 }, 
          mb: 5, 
          background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
          color: 'white',
          borderRadius: 4,
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <Box sx={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
          <DirectionsBusIcon sx={{ fontSize: 48, opacity: 0.9 }} />
          <Typography variant="h3" component="h1">
            Live Bus Tracking
          </Typography>
        </Box>
        <Typography variant="h6" sx={{ mt: 2, opacity: 0.8, position: 'relative', zIndex: 1, fontWeight: 400 }}>
          Real-time monitoring of all active buses in the network
        </Typography>
        
        {/* Decorative background shape */}
        <Box sx={{
          position: 'absolute',
          top: -100,
          right: -50,
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
          pointerEvents: 'none'
        }} />
      </Paper>

      {error && (
        <Alert severity="error" className="fade-in-up" sx={{ mb: 4, borderRadius: 2 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={4}>
        {buses.map((bus, index) => (
          <Grid item xs={12} sm={6} md={4} key={bus.id} 
                className="fade-in-up" 
                style={{ animationDelay: `${index * 0.1}s` }}>
            <Card
              className="glass-panel"
              elevation={0}
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                backgroundColor: 'rgba(255,255,255,0.85)',
                '&:hover': {
                  transform: 'translateY(-8px)',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                },
              }}
            >
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <DirectionsBusIcon color="primary" />
                  <Typography variant="h6" component="div">
                    Bus #{bus.bus_number}
                  </Typography>
                  <Chip
                    label={bus.status}
                    size="small"
                    sx={{
                      ml: 'auto',
                      backgroundColor: getStatusColor(bus.status),
                      color: 'white',
                      fontWeight: 500,
                    }}
                  />
                </Box>

                <Divider sx={{ my: 1.5 }} />

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <LocationOnIcon color="action" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
                    Model: {bus.model || 'N/A'}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <AccessTimeIcon color="action" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="text.secondary">
                    Capacity: {bus.capacity} passengers
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <AccessTimeIcon color="action" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="text.secondary">
                    Start Time: {formatTime(bus.start_time)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <AccessTimeIcon color="action" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="text.secondary">
                    End Time: {formatTime(bus.end_time)}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                  <RouteIcon color="action" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="text.secondary">
                    Route ID: {bus.route_id || 'Not assigned'}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 2 }}>
                  <Typography
                    variant="caption" 
                    color="text.secondary"
                    sx={{ fontStyle: 'italic' }}
                  >
                    Added: {new Date(bus.created_at).toLocaleString()}
                  </Typography>
                  <Button
                    size="small"
                    startIcon={<ExpandMoreIcon />}
                    onClick={() => toggleBusExpansion(bus.id)}
                    sx={{
                      transform: expandedBuses[bus.id] ? 'rotate(180deg)' : 'none',
                      transition: 'transform 0.2s',
                    }}
                  >
                    {expandedBuses[bus.id] ? 'Hide Details' : 'Show Details'}
                  </Button>
                </Box>

                <Collapse in={expandedBuses[bus.id]}>
                  <Divider sx={{ my: 1.5 }} />
                  <List dense>
                    {renderRouteDetails(bus.id)}
                  </List>
                </Collapse>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}

export default BusList;