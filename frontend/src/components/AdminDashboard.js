import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Grid,
  Card,
  CardContent,
  IconButton,
  Box,
  Alert,
  Snackbar,
  Tabs,
  Tab,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DirectionsBusIcon from '@mui/icons-material/DirectionsBus';
import axios from 'axios';

function TabPanel({ children, value, index }) {
  return (
    <div hidden={value !== index} style={{ padding: '20px 0' }}>
      {value === index && children}
    </div>
  );
}

function AdminDashboard() {
  const [tabValue, setTabValue] = useState(0);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [open, setOpen] = useState(false);
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);
  const [editingBus, setEditingBus] = useState(null);
  const [editingDriver, setEditingDriver] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [busFormData, setBusFormData] = useState({
    bus_number: '',
    capacity: '',
    model: '',
    manufacturer: '',
    year_of_manufacture: '',
    status: 'active',
    driver_id: '',
    start_time: '',
    end_time: '',
    route_id: ''
  });

  const [driverFormData, setDriverFormData] = useState({
    driver_name: '',
    license_number: '',
    contact_number: '',
    status: 'Available',
  });

  useEffect(() => {
    fetchBuses();
    fetchDrivers();
  }, []);

  const fetchBuses = async () => {
    try {
      const response = await axios.get('/buses');
      setBuses(response.data);
    } catch (error) {
      console.error('Error fetching buses:', error);
      setError('Failed to fetch buses. Please try again.');
    }
  };

  const fetchDrivers = async () => {
    try {
      const response = await axios.get('/drivers');
      setDrivers(response.data);
    } catch (error) {
      console.error('Error fetching drivers:', error);
      setError('Failed to fetch drivers. Please try again.');
    }
  };



  const handleBusDialogOpen = (bus = null) => {
    setError('');
    if (bus) {
      setEditingBus(bus);
      setBusFormData(bus);
    } else {
      setEditingBus(null);
      setBusFormData({
        bus_number: '',
        capacity: '',
        model: '',
        manufacturer: '',
        year_of_manufacture: '',
        status: 'active',
        driver_id: '',
        start_time: '',
        end_time: '',
        route_id: ''
      });
    }
    setOpen(true);
  };

  const handleDriverDialogOpen = (driver = null) => {
    setError('');
    if (driver) {
      setEditingDriver(driver);
      setDriverFormData(driver);
    } else {
      setEditingDriver(null);
      setDriverFormData({
        driver_name: '',
        license_number: '',
        contact_number: '',
        status: 'Available',
      });
    }
    setDriverDialogOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setDriverDialogOpen(false);
    setEditingBus(null);
    setEditingDriver(null);
    setError('');
  };

  const handleBusSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      // Convert capacity and year to numbers
      const formData = {
        ...busFormData,
        capacity: parseInt(busFormData.capacity),
        year_of_manufacture: busFormData.year_of_manufacture ? parseInt(busFormData.year_of_manufacture) : null,
        driver_id: busFormData.driver_id || null,
        route_id: busFormData.route_id || null
      };

      console.log('Submitting bus data:', formData);

      if (editingBus) {
        await axios.put(`/buses/${editingBus.id}`, formData);
        setSuccess('Bus updated successfully!');
      } else {
        await axios.post('/buses', formData);
        setSuccess('New bus added successfully!');
      }
      fetchBuses();
      handleClose();
    } catch (error) {
      console.error('Error saving bus:', error);
      setError(error.response?.data?.error || 'Failed to save bus. Please try again.');
    }
  };

  const handleDriverSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editingDriver) {
        await axios.put(`/drivers/${editingDriver.id}`, driverFormData);
        setSuccess('Driver updated successfully!');
      } else {
        await axios.post('/drivers', driverFormData);
        setSuccess('New driver added successfully!');
      }
      fetchDrivers();
      handleClose();
    } catch (error) {
      console.error('Error saving driver:', error);
      setError(error.response?.data?.error || 'Failed to save driver. Please try again.');
    }
  };

  const handleBusChange = (e) => {
    setBusFormData({
      ...busFormData,
      [e.target.name]: e.target.value,
    });
  };

  const handleDriverChange = (e) => {
    setDriverFormData({
      ...driverFormData,
      [e.target.name]: e.target.value,
    });
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
          <Tab label="Buses" />
          <Tab label="Drivers" />
        </Tabs>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
          <Typography variant="h4" component="h1">
            Bus Management
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<DirectionsBusIcon />}
            onClick={() => handleBusDialogOpen()}
          >
            Add New Bus
          </Button>
        </Box>

        <Grid container spacing={3}>
          {buses.map((bus) => (
            <Grid item xs={12} sm={6} md={4} key={bus.id} className="fade-in-up">
              <Card className="glass-panel" elevation={0} sx={{ backgroundColor: 'rgba(255,255,255,0.85)' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="h6" component="div">
                      Bus #{bus.bus_number}
                    </Typography>
                    <IconButton onClick={() => handleBusDialogOpen(bus)}>
                      <EditIcon />
                    </IconButton>
                  </Box>
                  <Typography color="text.secondary" gutterBottom>
                    Model: {bus.model} ({bus.year_of_manufacture})
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Manufacturer: {bus.manufacturer}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Capacity: {bus.capacity} passengers
                  </Typography>
                  <Typography 
                    variant="body2" 
                    sx={{ 
                      color: bus.status === 'inactive' ? 'error.main' : 
                            bus.status === 'maintenance' ? 'warning.main' : 
                            'success.main',
                      fontWeight: 'bold'
                    }}
                  >
                    Status: {bus.status.charAt(0).toUpperCase() + bus.status.slice(1)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
          <Typography variant="h4" component="h1">
            Driver Management
          </Typography>
          <Button
            variant="contained"
            color="primary"
            startIcon={<PersonAddIcon />}
            onClick={() => handleDriverDialogOpen()}
          >
            Add New Driver
          </Button>
        </Box>

        <Grid container spacing={3}>
          {drivers.map((driver) => (
            <Grid item xs={12} sm={6} md={4} key={driver.id} className="fade-in-up">
              <Card className="glass-panel" elevation={0} sx={{ backgroundColor: 'rgba(255,255,255,0.85)' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Typography variant="h6" component="div">
                      {driver.driver_name}
                    </Typography>
                    <IconButton onClick={() => handleDriverDialogOpen(driver)}>
                      <EditIcon />
                    </IconButton>
                  </Box>
                  <Typography color="text.secondary" gutterBottom>
                    License: {driver.license_number}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    Contact: {driver.contact_number}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Status: {driver.status}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </TabPanel>

      {/* Bus Dialog */}
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingBus ? 'Edit Bus' : 'Add New Bus'}
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleBusSubmit} sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Bus Number"
                  name="bus_number"
                  value={busFormData.bus_number}
                  onChange={handleBusChange}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Capacity"
                  name="capacity"
                  type="number"
                  value={busFormData.capacity}
                  onChange={handleBusChange}
                  required
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Model"
                  name="model"
                  value={busFormData.model}
                  onChange={handleBusChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Manufacturer"
                  name="manufacturer"
                  value={busFormData.manufacturer}
                  onChange={handleBusChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Year of Manufacture"
                  name="year_of_manufacture"
                  type="number"
                  value={busFormData.year_of_manufacture}
                  onChange={handleBusChange}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth required>
                  <InputLabel>Status</InputLabel>
                  <Select
                    name="status"
                    value={busFormData.status}
                    onChange={handleBusChange}
                    label="Status"
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                    <MenuItem value="maintenance">Maintenance</MenuItem>
                    <MenuItem value="delayed">Delayed</MenuItem>
                    <MenuItem value="on_time">On Time</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Driver ID"
                  name="driver_id"
                  value={busFormData.driver_id}
                  onChange={handleBusChange}
                  placeholder="Enter driver ID"
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Route ID"
                  name="route_id"
                  value={busFormData.route_id}
                  onChange={handleBusChange}
                  placeholder="Enter route ID"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Start Time"
                  name="start_time"
                  type="time"
                  value={busFormData.start_time}
                  onChange={handleBusChange}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="End Time"
                  name="end_time"
                  type="time"
                  value={busFormData.end_time}
                  onChange={handleBusChange}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button onClick={handleBusSubmit} variant="contained" color="primary">
            {editingBus ? 'Update' : 'Add'} Bus
          </Button>
        </DialogActions>
      </Dialog>

      {/* Driver Dialog */}
      <Dialog open={driverDialogOpen} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>{editingDriver ? 'Edit Driver' : 'Add New Driver'}</DialogTitle>
        <form onSubmit={handleDriverSubmit}>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  required
                  name="driver_name"
                  label="Driver Name"
                  fullWidth
                  value={driverFormData.driver_name}
                  onChange={handleDriverChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  required
                  name="license_number"
                  label="License Number"
                  fullWidth
                  value={driverFormData.license_number}
                  onChange={handleDriverChange}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  required
                  name="contact_number"
                  label="Contact Number"
                  fullWidth
                  value={driverFormData.contact_number}
                  onChange={handleDriverChange}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth required>
                  <InputLabel>Status</InputLabel>
                  <Select
                    name="status"
                    value={driverFormData.status}
                    onChange={handleDriverChange}
                    label="Status"
                  >
                    <MenuItem value="Available">Available</MenuItem>
                    <MenuItem value="On Duty">On Duty</MenuItem>
                    <MenuItem value="Off Duty">Off Duty</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained" color="primary">
              {editingDriver ? 'Update' : 'Add'} Driver
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Snackbar
        open={!!success}
        autoHideDuration={6000}
        onClose={() => setSuccess('')}
        message={success}
      />
    </Container>
  );
}

export default AdminDashboard; 