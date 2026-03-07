import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Slider,
  Grid,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Alert,
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  AttachMoney,
  Speed,
  CheckCircle,
  Refresh,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';

// Base metrics
const BASE_METRICS = {
  totalPipeline: 2450000,
  weightedPipeline: 1470000,
  quota: 1000000,
  avgDealSize: 70000,
  conversionRate: 40,
  salesCycle: 68,
  atRiskDeals: 3,
  atRiskValue: 370000,
};

const WhatIfPanel: React.FC = () => {
  const [scenario, setScenario] = useState('custom');
  const [conversionRate, setConversionRate] = useState(40);
  const [avgDealSize, setAvgDealSize] = useState(70);
  const [salesCycle, setSalesCycle] = useState(68);
  const [atRiskRecovery, setAtRiskRecovery] = useState(50);
  
  const [results, setResults] = useState({
    newPipeline: BASE_METRICS.totalPipeline,
    newWeighted: BASE_METRICS.weightedPipeline,
    newQuotaAttainment: 147,
    revenueImpact: 0,
    dealsImpact: 0,
    timeImpact: 0,
  });

  // Calculate impact whenever sliders change
  useEffect(() => {
    calculateImpact();
  }, [conversionRate, avgDealSize, salesCycle, atRiskRecovery]);

  const calculateImpact = () => {
    // Conversion rate impact
    const conversionMultiplier = conversionRate / BASE_METRICS.conversionRate;
    
    // Deal size impact
    const dealSizeMultiplier = (avgDealSize * 1000) / BASE_METRICS.avgDealSize;
    
    // At-risk recovery impact
    const recoveredValue = (BASE_METRICS.atRiskValue * atRiskRecovery) / 100;
    
    // Calculate new metrics
    const newWeighted = (BASE_METRICS.weightedPipeline * conversionMultiplier * dealSizeMultiplier) + recoveredValue;
    const newPipeline = BASE_METRICS.totalPipeline * dealSizeMultiplier + recoveredValue;
    const newQuotaAttainment = (newWeighted / BASE_METRICS.quota) * 100;
    
    // Calculate impacts
    const revenueImpact = newWeighted - BASE_METRICS.weightedPipeline;
    const dealsImpact = ((conversionRate - BASE_METRICS.conversionRate) / BASE_METRICS.conversionRate) * 100;
    const timeImpact = salesCycle - BASE_METRICS.salesCycle;

    setResults({
      newPipeline,
      newWeighted,
      newQuotaAttainment,
      revenueImpact,
      dealsImpact,
      timeImpact,
    });
  };

  const handleScenarioChange = (newScenario: string) => {
    setScenario(newScenario);
    
    switch (newScenario) {
      case 'optimistic':
        setConversionRate(50);
        setAvgDealSize(85);
        setSalesCycle(55);
        setAtRiskRecovery(75);
        break;
      case 'pessimistic':
        setConversionRate(30);
        setAvgDealSize(60);
        setSalesCycle(80);
        setAtRiskRecovery(25);
        break;
      case 'aggressive':
        setConversionRate(55);
        setAvgDealSize(90);
        setSalesCycle(50);
        setAtRiskRecovery(90);
        break;
      case 'baseline':
        resetToBaseline();
        break;
      default:
        // custom - don't change values
        break;
    }
  };

  const resetToBaseline = () => {
    setConversionRate(BASE_METRICS.conversionRate);
    setAvgDealSize(BASE_METRICS.avgDealSize / 1000);
    setSalesCycle(BASE_METRICS.salesCycle);
    setAtRiskRecovery(50);
    setScenario('baseline');
  };

  // Chart data
  const comparisonData = [
    {
      metric: 'Current',
      weighted: (BASE_METRICS.weightedPipeline / 1000000).toFixed(2),
      quota: (BASE_METRICS.quota / 1000000).toFixed(2),
    },
    {
      metric: 'Projected',
      weighted: (results.newWeighted / 1000000).toFixed(2),
      quota: (BASE_METRICS.quota / 1000000).toFixed(2),
    },
  ];

  const impactData = [
    { category: 'Revenue', impact: (results.revenueImpact / 1000).toFixed(0) },
    { category: 'Deals Won', impact: results.dealsImpact.toFixed(0) },
    { category: 'Time Saved', impact: -results.timeImpact },
  ];

  return (
    <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          📊 What-If Scenario Planner
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Adjust variables to see the potential impact on your pipeline and revenue
        </Typography>
      </Box>

      {/* Scenario Selector */}
      <Box sx={{ mb: 3 }}>
        <FormControl fullWidth size="small">
          <InputLabel>Preset Scenario</InputLabel>
          <Select
            value={scenario}
            label="Preset Scenario"
            onChange={(e) => handleScenarioChange(e.target.value)}
          >
            <MenuItem value="baseline">Baseline (Current State)</MenuItem>
            <MenuItem value="optimistic">Optimistic Growth</MenuItem>
            <MenuItem value="pessimistic">Conservative Outlook</MenuItem>
            <MenuItem value="aggressive">Aggressive Expansion</MenuItem>
            <MenuItem value="custom">Custom Scenario</MenuItem>
          </Select>
        </FormControl>
        <Button
          startIcon={<Refresh />}
          onClick={resetToBaseline}
          size="small"
          sx={{ mt: 1, textTransform: 'none' }}
        >
          Reset to Baseline
        </Button>
      </Box>

      <Divider sx={{ my: 3 }} />

      {/* Adjustable Variables */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Conversion Rate: {conversionRate}%
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
              Percentage of deals that close successfully
            </Typography>
            <Slider
              value={conversionRate}
              onChange={(_, value) => {
                setConversionRate(value as number);
                setScenario('custom');
              }}
              min={20}
              max={70}
              step={5}
              marks
              valueLabelDisplay="auto"
              sx={{
                '& .MuiSlider-thumb': {
                  bgcolor: '#667eea',
                },
                '& .MuiSlider-track': {
                  bgcolor: '#667eea',
                },
                '& .MuiSlider-rail': {
                  bgcolor: '#e0e0e0',
                },
              }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">20%</Typography>
              <Typography variant="caption" color="text.secondary">70%</Typography>
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Average Deal Size: ${avgDealSize}K
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
              Average value per closed deal
            </Typography>
            <Slider
              value={avgDealSize}
              onChange={(_, value) => {
                setAvgDealSize(value as number);
                setScenario('custom');
              }}
              min={40}
              max={120}
              step={5}
              marks
              valueLabelDisplay="auto"
              sx={{
                '& .MuiSlider-thumb': {
                  bgcolor: '#764ba2',
                },
                '& .MuiSlider-track': {
                  bgcolor: '#764ba2',
                },
              }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">$40K</Typography>
              <Typography variant="caption" color="text.secondary">$120K</Typography>
            </Box>
          </Box>
        </Grid>

        <Grid item xs={12} md={6}>
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Sales Cycle: {salesCycle} days
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
              Average time from prospecting to close
            </Typography>
            <Slider
              value={salesCycle}
              onChange={(_, value) => {
                setSalesCycle(value as number);
                setScenario('custom');
              }}
              min={40}
              max={100}
              step={5}
              marks
              valueLabelDisplay="auto"
              sx={{
                '& .MuiSlider-thumb': {
                  bgcolor: '#ff9800',
                },
                '& .MuiSlider-track': {
                  bgcolor: '#ff9800',
                },
              }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">40 days</Typography>
              <Typography variant="caption" color="text.secondary">100 days</Typography>
            </Box>
          </Box>

          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              At-Risk Deal Recovery: {atRiskRecovery}%
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
              Percentage of at-risk deals you can save
            </Typography>
            <Slider
              value={atRiskRecovery}
              onChange={(_, value) => {
                setAtRiskRecovery(value as number);
                setScenario('custom');
              }}
              min={0}
              max={100}
              step={10}
              marks
              valueLabelDisplay="auto"
              sx={{
                '& .MuiSlider-thumb': {
                  bgcolor: '#4caf50',
                },
                '& .MuiSlider-track': {
                  bgcolor: '#4caf50',
                },
              }}
            />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
              <Typography variant="caption" color="text.secondary">0%</Typography>
              <Typography variant="caption" color="text.secondary">100%</Typography>
            </Box>
          </Box>
        </Grid>
      </Grid>

      <Divider sx={{ my: 3 }} />

      {/* Impact Summary */}
      <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
        Projected Impact
      </Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: results.revenueImpact >= 0 ? '#e8f5e9' : '#ffebee' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                {results.revenueImpact >= 0 ? (
                  <TrendingUp sx={{ color: '#4caf50', mr: 1 }} />
                ) : (
                  <TrendingDown sx={{ color: '#f44336', mr: 1 }} />
                )}
                <Typography variant="body2" color="text.secondary">
                  Revenue Impact
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: results.revenueImpact >= 0 ? '#4caf50' : '#f44336' }}>
                {results.revenueImpact >= 0 ? '+' : ''}${(results.revenueImpact / 1000).toFixed(0)}K
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: '#e3f2fd' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <AttachMoney sx={{ color: '#2196f3', mr: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  New Weighted Pipeline
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#2196f3' }}>
                ${(results.newWeighted / 1000000).toFixed(2)}M
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: results.newQuotaAttainment >= 100 ? '#e8f5e9' : '#fff3e0' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <CheckCircle sx={{ color: results.newQuotaAttainment >= 100 ? '#4caf50' : '#ff9800', mr: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  Quota Attainment
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: results.newQuotaAttainment >= 100 ? '#4caf50' : '#ff9800' }}>
                {results.newQuotaAttainment.toFixed(0)}%
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ bgcolor: results.timeImpact <= 0 ? '#e8f5e9' : '#ffebee' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                <Speed sx={{ color: results.timeImpact <= 0 ? '#4caf50' : '#f44336', mr: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  Time Impact
                </Typography>
              </Box>
              <Typography variant="h5" sx={{ fontWeight: 700, color: results.timeImpact <= 0 ? '#4caf50' : '#f44336' }}>
                {results.timeImpact > 0 ? '+' : ''}{results.timeImpact} days
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Insights */}
      {results.revenueImpact > 100000 && (
        <Alert severity="success" sx={{ mb: 3 }}>
          <strong>Great potential!</strong> This scenario could add ${(results.revenueImpact / 1000).toFixed(0)}K to your pipeline. 
          {results.newQuotaAttainment >= 150 && ' You would exceed 150% of quota!'}
        </Alert>
      )}
      {results.revenueImpact < -50000 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          <strong>Caution:</strong> This scenario shows a potential decrease of ${Math.abs(results.revenueImpact / 1000).toFixed(0)}K. 
          Consider strategies to improve conversion rates or deal sizes.
        </Alert>
      )}

      {/* Charts */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
            Current vs Projected Revenue
          </Typography>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="metric" />
              <YAxis />
              <Tooltip />
              <Legend />
              <ReferenceLine y={1.0} stroke="#f44336" strokeDasharray="3 3" label="Quota" />
              <Bar dataKey="weighted" fill="#667eea" name="Weighted Pipeline ($M)" />
            </BarChart>
          </ResponsiveContainer>
        </Grid>

        <Grid item xs={12} md={6}>
          <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 600 }}>
            Impact Breakdown
          </Typography>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={impactData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="impact" fill="#764ba2" name="Change">
                {impactData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={parseFloat(entry.impact) >= 0 ? '#4caf50' : '#f44336'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Grid>
      </Grid>
    </Paper>
  );
};

export default WhatIfPanel;
