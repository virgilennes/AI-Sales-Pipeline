import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Paper,
  Button,
  AppBar,
  Toolbar,
  Grid,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
  Badge,
} from '@mui/material';
import {
  Logout,
  TrendingUp,
  AttachMoney,
  Warning,
  CheckCircle,
  Schedule,
  Person,
  Close,
  Phone,
  Email,
  Event,
  Business,
  CalendarToday,
  TrendingDown,
  FiberManualRecord,
  Notifications,
  EmojiEvents,
  TrendingFlat,
  Update,
} from '@mui/icons-material';
import AIChatPanel from '../components/AIChatPanel';
import WhatIfPanel from '../components/WhatIfPanel';

// Health Score Calculation Function
const calculateHealthScore = (deal: any): { score: number; color: string; label: string; factors: string[] } => {
  let score = 100;
  const factors: string[] = [];

  // Factor 1: Days in stage (if applicable)
  if (deal.daysInStage !== undefined) {
    if (deal.daysInStage > 30) {
      score -= 30;
      factors.push('Deal stagnant (30+ days in stage)');
    } else if (deal.daysInStage > 20) {
      score -= 20;
      factors.push('Slow progress (20+ days in stage)');
    } else if (deal.daysInStage > 14) {
      score -= 10;
      factors.push('Moderate pace (14+ days in stage)');
    }
  }

  // Factor 2: Days since last activity
  if (deal.lastActivity) {
    const lastActivityDate = new Date(deal.lastActivity);
    const today = new Date();
    const daysSinceActivity = Math.floor((today.getTime() - lastActivityDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysSinceActivity > 14) {
      score -= 25;
      factors.push(`No activity in ${daysSinceActivity} days`);
    } else if (daysSinceActivity > 7) {
      score -= 15;
      factors.push(`Limited activity (${daysSinceActivity} days)`);
    }
  }

  // Factor 3: Probability (if applicable)
  if (deal.probability !== undefined) {
    if (deal.probability < 50) {
      score -= 15;
      factors.push('Low win probability');
    } else if (deal.probability >= 80) {
      score += 10;
      factors.push('High win probability');
    }
  }

  // Factor 4: Stage-specific factors
  if (deal.stage === 'Negotiation' && deal.daysInStage > 25) {
    score -= 20;
    factors.push('Extended negotiation period');
  }

  if (deal.risk) {
    score -= 20;
    factors.push(`Risk: ${deal.risk}`);
  }

  // Ensure score stays within 0-100
  score = Math.max(0, Math.min(100, score));

  // Determine color and label
  let color: string;
  let label: string;
  
  if (score >= 75) {
    color = '#4caf50'; // Green
    label = 'Healthy';
  } else if (score >= 50) {
    color = '#ff9800'; // Orange
    label = 'At Risk';
  } else {
    color = '#f44336'; // Red
    label = 'Critical';
  }

  if (factors.length === 0) {
    factors.push('All indicators positive');
  }

  return { score, color, label, factors };
};

// Activity Feed Data
const activityFeed = [
  {
    id: 1,
    type: 'win',
    icon: EmojiEvents,
    color: '#4caf50',
    title: 'Deal Closed Won!',
    description: 'Quantum Corp - Integration Services ($210K)',
    user: 'David Kim',
    timestamp: '2 hours ago',
  },
  {
    id: 2,
    type: 'stage_change',
    icon: TrendingUp,
    color: '#2196f3',
    title: 'Deal Advanced to Negotiation',
    description: 'Summit Corp moved from Proposal',
    user: 'Sarah Johnson',
    timestamp: '4 hours ago',
  },
  {
    id: 3,
    type: 'alert',
    icon: Warning,
    color: '#ff9800',
    title: 'Deal Needs Attention',
    description: 'Acme Corp - No activity in 18 days',
    user: 'System Alert',
    timestamp: '5 hours ago',
  },
  {
    id: 4,
    type: 'activity',
    icon: Phone,
    color: '#9c27b0',
    title: 'Call Completed',
    description: 'Discovery call with Beta Corp',
    user: 'Michael Chen',
    timestamp: '6 hours ago',
  },
  {
    id: 5,
    type: 'stage_change',
    icon: TrendingFlat,
    color: '#2196f3',
    title: 'Deal Advanced to Proposal',
    description: 'Nu Technologies moved from Qualification',
    user: 'Sarah Johnson',
    timestamp: '8 hours ago',
  },
  {
    id: 6,
    type: 'activity',
    icon: Email,
    color: '#9c27b0',
    title: 'Proposal Sent',
    description: 'Sent pricing proposal to Phi Systems',
    user: 'Sarah Johnson',
    timestamp: '10 hours ago',
  },
  {
    id: 7,
    type: 'win',
    icon: EmojiEvents,
    color: '#4caf50',
    title: 'Deal Closed Won!',
    description: 'Triumph Partners ($79K)',
    user: 'Sarah Johnson',
    timestamp: '1 day ago',
  },
  {
    id: 8,
    type: 'alert',
    icon: Warning,
    color: '#ff9800',
    title: 'Deal At Risk',
    description: 'TechCo - Close date pushed 3 times',
    user: 'System Alert',
    timestamp: '1 day ago',
  },
  {
    id: 9,
    type: 'activity',
    icon: Event,
    color: '#9c27b0',
    title: 'Meeting Scheduled',
    description: 'Executive alignment with Global Systems',
    user: 'Emily Rodriguez',
    timestamp: '1 day ago',
  },
  {
    id: 10,
    type: 'stage_change',
    icon: TrendingUp,
    color: '#2196f3',
    title: 'New Deal Created',
    description: 'Alpha Systems - Enterprise License ($45K)',
    user: 'Sarah Johnson',
    timestamp: '2 days ago',
  },
];

// Dummy data for the dashboard
const pipelineMetrics = {
  totalValue: 2450000,
  weightedPipeline: 1470000,
  coverageRatio: 2.45,
  staleDeals: 8,
};

const dealsByStage = [
  { stage: 'Prospecting', count: 12, value: 450000, color: '#9c27b0' },
  { stage: 'Qualification', count: 8, value: 380000, color: '#2196f3' },
  { stage: 'Proposal', count: 6, value: 520000, color: '#ff9800' },
  { stage: 'Negotiation', count: 4, value: 680000, color: '#f44336' },
  { stage: 'Closed Won', count: 5, value: 420000, color: '#4caf50' },
];

// Detailed deals by stage
const dealsByStageDetails = {
  'Prospecting': [
    { name: 'Alpha Systems', value: 45000, owner: 'Sarah Johnson', daysInStage: 5, nextAction: 'Initial discovery call scheduled' },
    { name: 'Beta Corp', value: 38000, owner: 'Michael Chen', daysInStage: 3, nextAction: 'Send product overview deck' },
    { name: 'Gamma Industries', value: 52000, owner: 'Emily Rodriguez', daysInStage: 8, nextAction: 'Follow-up on initial inquiry' },
    { name: 'Delta Solutions', value: 41000, owner: 'David Kim', daysInStage: 2, nextAction: 'Schedule needs assessment meeting' },
    { name: 'Epsilon Tech', value: 35000, owner: 'Sarah Johnson', daysInStage: 12, nextAction: 'Re-engage with decision maker' },
    { name: 'Zeta Enterprises', value: 48000, owner: 'Michael Chen', daysInStage: 6, nextAction: 'Qualify budget and timeline' },
    { name: 'Eta Partners', value: 33000, owner: 'Emily Rodriguez', daysInStage: 4, nextAction: 'Identify key stakeholders' },
    { name: 'Theta Group', value: 39000, owner: 'David Kim', daysInStage: 7, nextAction: 'Send case studies' },
    { name: 'Iota LLC', value: 44000, owner: 'Sarah Johnson', daysInStage: 9, nextAction: 'Schedule product demo' },
    { name: 'Kappa Inc', value: 37000, owner: 'Michael Chen', daysInStage: 5, nextAction: 'Discuss pain points' },
    { name: 'Lambda Co', value: 42000, owner: 'Emily Rodriguez', daysInStage: 3, nextAction: 'Connect with technical team' },
    { name: 'Mu Systems', value: 46000, owner: 'David Kim', daysInStage: 11, nextAction: 'Confirm interest level' },
  ],
  'Qualification': [
    { name: 'Nu Technologies', value: 55000, owner: 'Sarah Johnson', daysInStage: 14, nextAction: 'Validate budget authority' },
    { name: 'Xi Solutions', value: 48000, owner: 'Michael Chen', daysInStage: 10, nextAction: 'Confirm decision timeline' },
    { name: 'Omicron Corp', value: 62000, owner: 'Emily Rodriguez', daysInStage: 8, nextAction: 'Map buying committee' },
    { name: 'Pi Industries', value: 41000, owner: 'David Kim', daysInStage: 12, nextAction: 'Assess technical requirements' },
    { name: 'Rho Partners', value: 53000, owner: 'Sarah Johnson', daysInStage: 6, nextAction: 'Identify competing solutions' },
    { name: 'Sigma Group', value: 38000, owner: 'Michael Chen', daysInStage: 15, nextAction: 'Qualify BANT criteria' },
    { name: 'Tau Enterprises', value: 47000, owner: 'Emily Rodriguez', daysInStage: 9, nextAction: 'Schedule executive meeting' },
    { name: 'Upsilon LLC', value: 36000, owner: 'David Kim', daysInStage: 11, nextAction: 'Confirm project scope' },
  ],
  'Proposal': [
    { name: 'Phi Systems', value: 95000, owner: 'Sarah Johnson', daysInStage: 18, nextAction: 'Present ROI analysis' },
    { name: 'Chi Technologies', value: 88000, owner: 'Michael Chen', daysInStage: 12, nextAction: 'Address pricing questions' },
    { name: 'Psi Solutions', value: 102000, owner: 'Emily Rodriguez', daysInStage: 15, nextAction: 'Customize proposal terms' },
    { name: 'Omega Corp', value: 78000, owner: 'David Kim', daysInStage: 20, nextAction: 'Follow up on proposal review' },
    { name: 'Acme Corp', value: 125000, owner: 'KJ', daysInStage: 22, nextAction: 'Re-engage decision maker' },
    { name: 'Zenith Industries', value: 32000, owner: 'Michael Chen', daysInStage: 10, nextAction: 'Schedule proposal presentation' },
  ],
  'Negotiation': [
    { name: 'Apex Technologies', value: 210000, owner: 'David Kim', daysInStage: 25, nextAction: 'Finalize contract terms' },
    { name: 'Summit Corp', value: 185000, owner: 'Sarah Johnson', daysInStage: 20, nextAction: 'Legal review in progress' },
    { name: 'Peak Solutions', value: 196000, owner: 'Michael Chen', daysInStage: 18, nextAction: 'Negotiate payment terms' },
    { name: 'TechCo Industries', value: 89000, owner: 'Michael Chen', daysInStage: 30, nextAction: 'Address final concerns' },
  ],
  'Closed Won': [
    { name: 'Victory Systems', value: 95000, owner: 'Sarah Johnson', closedDate: '2024-02-28', dealCycle: 45 },
    { name: 'Success Corp', value: 88000, owner: 'Michael Chen', closedDate: '2024-02-25', dealCycle: 52 },
    { name: 'Champion Industries', value: 76000, owner: 'Emily Rodriguez', closedDate: '2024-02-22', dealCycle: 38 },
    { name: 'Winner LLC', value: 82000, owner: 'David Kim', closedDate: '2024-02-20', dealCycle: 41 },
    { name: 'Triumph Partners', value: 79000, owner: 'Sarah Johnson', closedDate: '2024-02-18', dealCycle: 48 },
  ],
};

const atRiskDeals = [
  {
    id: 5,
    name: 'Acme Corp - Enterprise License',
    value: 125000,
    stage: 'Proposal',
    probability: 65,
    owner: 'KJ',
    account: 'Acme Corporation',
    closeDate: '2024-03-12',
    region: 'East',
    productLine: 'Enterprise Software',
    createdDate: '2024-01-05',
    lastActivity: '2024-02-10',
    risk: 'No activity in 18 days',
    activities: [
      { type: 'email', date: '2024-02-10', note: 'Sent follow-up email requesting feedback on proposal' },
      { type: 'call', date: '2024-02-03', note: 'Left voicemail for decision maker' },
      { type: 'meeting', date: '2024-01-28', note: 'Presented proposal to executive team' },
    ],
    notes: 'URGENT: No response from client in 18 days. Last contact was after proposal presentation. Need to re-engage immediately. Decision maker may be evaluating competitors.',
  },
  {
    id: 6,
    name: 'TechCo - Cloud Migration',
    value: 89000,
    stage: 'Negotiation',
    probability: 75,
    owner: 'Michael Chen',
    account: 'TechCo Industries',
    closeDate: '2024-03-25',
    region: 'West',
    productLine: 'Cloud Services',
    createdDate: '2023-11-10',
    lastActivity: '2024-02-28',
    risk: 'Close date pushed 3 times',
    activities: [
      { type: 'call', date: '2024-02-28', note: 'Discussed revised timeline due to internal resource constraints' },
      { type: 'meeting', date: '2024-02-20', note: 'Budget review meeting - requested additional time' },
      { type: 'email', date: '2024-02-15', note: 'Client requested to push close date to Q2' },
    ],
    notes: 'WARNING: Close date has been pushed back 3 times. Original close date was January 15th. Client cites budget approval delays and internal resource constraints. May indicate lack of urgency or competing priorities.',
  },
  {
    id: 7,
    name: 'Global Systems - Integration',
    value: 156000,
    stage: 'Qualification',
    probability: 45,
    owner: 'Emily Rodriguez',
    account: 'Global Systems LLC',
    closeDate: '2024-04-10',
    region: 'Central',
    productLine: 'Integration Services',
    createdDate: '2024-01-20',
    lastActivity: '2024-02-27',
    risk: 'Engagement score declined 35%',
    activities: [
      { type: 'call', date: '2024-02-27', note: 'Brief call - client seemed distracted and less engaged' },
      { type: 'email', date: '2024-02-22', note: 'Sent technical documentation - no response yet' },
      { type: 'meeting', date: '2024-02-12', note: 'Technical deep-dive - fewer attendees than expected' },
    ],
    notes: 'CONCERN: Engagement has significantly declined. Initial meetings had 8+ stakeholders, recent calls only 2-3. Response times have increased from same-day to 3-4 days. May indicate internal champion has lost influence or competing solution gaining traction.',
  },
];

const topPerformers = [
  {
    id: 1,
    name: 'Dani Hill',
    deals: 15,
    value: 750000,
    quota: 95,
    avatar: '🌟',
    role: 'Top Sales Executive',
    region: 'East',
    email: 'dani.hill@company.com',
    phone: '(555) 999-0001',
    dealsWon: 10,
    dealsInProgress: 5,
    avgDealSize: 50000,
    activities: {
      calls: 180,
      emails: 320,
      meetings: 42,
    },
    recentWins: [
      { name: 'Global Tech Inc', value: 125000, date: '2024-02-28' },
      { name: 'Enterprise Systems', value: 98000, date: '2024-02-24' },
      { name: 'Digital Dynamics', value: 87000, date: '2024-02-19' },
    ],
    strengths: 'Outstanding relationship builder with C-level executives. Exceptional closer with highest quota attainment. Consistently top performer.',
  },
  {
    id: 2,
    name: 'Sarah Johnson',
    deals: 12,
    value: 580000,
    quota: 85,
    avatar: '👩',
    role: 'Senior Sales Executive',
    region: 'East',
    email: 'sarah.johnson@company.com',
    phone: '(555) 123-4567',
    dealsWon: 8,
    dealsInProgress: 4,
    avgDealSize: 48333,
    activities: {
      calls: 145,
      emails: 289,
      meetings: 34,
    },
    recentWins: [
      { name: 'Enterprise Corp', value: 95000, date: '2024-02-25' },
      { name: 'Tech Solutions', value: 78000, date: '2024-02-18' },
      { name: 'Digital Inc', value: 62000, date: '2024-02-10' },
    ],
    strengths: 'Excellent at building relationships with C-level executives. Strong technical knowledge. Consistently exceeds quota.',
  },
  {
    id: 3,
    name: 'Michael Chen',
    deals: 10,
    value: 520000,
    quota: 78,
    avatar: '👨',
    role: 'Sales Executive',
    region: 'West',
    email: 'michael.chen@company.com',
    phone: '(555) 234-5678',
    dealsWon: 6,
    dealsInProgress: 4,
    avgDealSize: 52000,
    activities: {
      calls: 132,
      emails: 256,
      meetings: 28,
    },
    recentWins: [
      { name: 'Cloud Dynamics', value: 125000, date: '2024-02-22' },
      { name: 'Innovation Labs', value: 89000, date: '2024-02-15' },
      { name: 'Future Tech', value: 71000, date: '2024-02-08' },
    ],
    strengths: 'Expert in cloud solutions. Great at handling complex technical negotiations. Strong closer.',
  },
  {
    id: 4,
    name: 'Emily Rodriguez',
    deals: 9,
    value: 445000,
    quota: 72,
    avatar: '👩',
    role: 'Sales Executive',
    region: 'Central',
    email: 'emily.rodriguez@company.com',
    phone: '(555) 345-6789',
    dealsWon: 5,
    dealsInProgress: 4,
    avgDealSize: 49444,
    activities: {
      calls: 118,
      emails: 234,
      meetings: 25,
    },
    recentWins: [
      { name: 'Global Systems', value: 82000, date: '2024-02-20' },
      { name: 'Quantum Corp', value: 67000, date: '2024-02-12' },
      { name: 'Nexus Partners', value: 55000, date: '2024-02-05' },
    ],
    strengths: 'Exceptional at consultative selling. Strong pipeline management. High customer satisfaction scores.',
  },
  {
    id: 5,
    name: 'David Kim',
    deals: 8,
    value: 390000,
    quota: 68,
    avatar: '👨',
    role: 'Sales Executive',
    region: 'East',
    email: 'david.kim@company.com',
    phone: '(555) 456-7890',
    dealsWon: 4,
    dealsInProgress: 4,
    avgDealSize: 48750,
    activities: {
      calls: 105,
      emails: 198,
      meetings: 22,
    },
    recentWins: [
      { name: 'Apex Technologies', value: 98000, date: '2024-02-18' },
      { name: 'Vertex Solutions', value: 76000, date: '2024-02-10' },
      { name: 'Pinnacle Enterprises', value: 64000, date: '2024-02-03' },
    ],
    strengths: 'Strong in enterprise sales. Excellent at multi-threading. Good at navigating complex organizations.',
  },
];

const recentDeals = [
  {
    id: 1,
    name: 'Innovate Solutions - Enterprise License',
    value: 95000,
    stage: 'Proposal',
    probability: 70,
    owner: 'Sarah Johnson',
    account: 'Innovate Solutions Inc.',
    closeDate: '2024-03-15',
    region: 'East',
    productLine: 'Enterprise Software',
    createdDate: '2024-01-10',
    lastActivity: '2024-02-28',
    activities: [
      { type: 'call', date: '2024-02-28', note: 'Discussed pricing and implementation timeline' },
      { type: 'email', date: '2024-02-25', note: 'Sent proposal document with ROI analysis' },
      { type: 'meeting', date: '2024-02-20', note: 'Product demo with technical team' },
    ],
    notes: 'Strong interest in our enterprise platform. Decision maker is CFO who needs board approval. Competing with two other vendors.',
  },
  {
    id: 2,
    name: 'Digital Dynamics - Cloud Migration',
    value: 125000,
    stage: 'Negotiation',
    probability: 85,
    owner: 'Michael Chen',
    account: 'Digital Dynamics Corp',
    closeDate: '2024-03-08',
    region: 'West',
    productLine: 'Cloud Services',
    createdDate: '2023-12-15',
    lastActivity: '2024-03-01',
    activities: [
      { type: 'meeting', date: '2024-03-01', note: 'Contract negotiation meeting with legal team' },
      { type: 'call', date: '2024-02-27', note: 'Addressed security and compliance questions' },
      { type: 'email', date: '2024-02-24', note: 'Shared customer success stories and case studies' },
    ],
    notes: 'In final stages of negotiation. Legal review in progress. Very likely to close this month. Budget approved.',
  },
  {
    id: 3,
    name: 'Future Industries - Consulting Package',
    value: 78000,
    stage: 'Qualification',
    probability: 50,
    owner: 'Emily Rodriguez',
    account: 'Future Industries LLC',
    closeDate: '2024-04-20',
    region: 'Central',
    productLine: 'Consulting',
    createdDate: '2024-02-01',
    lastActivity: '2024-02-26',
    activities: [
      { type: 'call', date: '2024-02-26', note: 'Initial discovery call to understand requirements' },
      { type: 'email', date: '2024-02-22', note: 'Sent information packet and service overview' },
      { type: 'meeting', date: '2024-02-15', note: 'Introductory meeting with VP of Operations' },
    ],
    notes: 'Early stage opportunity. Need to better understand their pain points and budget. Scheduling follow-up for needs assessment.',
  },
  {
    id: 4,
    name: 'Quantum Corp - Integration Services',
    value: 210000,
    stage: 'Negotiation',
    probability: 90,
    owner: 'David Kim',
    account: 'Quantum Corporation',
    closeDate: '2024-03-05',
    region: 'East',
    productLine: 'Integration Services',
    createdDate: '2023-11-20',
    lastActivity: '2024-03-02',
    activities: [
      { type: 'meeting', date: '2024-03-02', note: 'Final pricing discussion with procurement team' },
      { type: 'call', date: '2024-02-29', note: 'Confirmed implementation timeline and resources' },
      { type: 'email', date: '2024-02-26', note: 'Sent final contract for review' },
    ],
    notes: 'Excellent opportunity. Strong relationship with CTO. Contract in final review. Expecting signature next week.',
  },
];

interface Deal {
  id: number;
  name: string;
  value: number;
  stage: string;
  probability: number;
  owner: string;
  account: string;
  closeDate: string;
  region: string;
  productLine: string;
  createdDate: string;
  lastActivity: string;
  activities: Array<{ type: string; date: string; note: string }>;
  notes: string;
  risk?: string;
}

interface Performer {
  id: number;
  name: string;
  deals: number;
  value: number;
  quota: number;
  avatar: string;
  role: string;
  region: string;
  email: string;
  phone: string;
  dealsWon: number;
  dealsInProgress: number;
  avgDealSize: number;
  activities: {
    calls: number;
    emails: number;
    meetings: number;
  };
  recentWins: Array<{ name: string; value: number; date: string }>;
  strengths: string;
}

const DashboardPage: React.FC = () => {
  const [selectedDeal, setSelectedDeal] = useState<Deal | null>(null);
  const [selectedPerformer, setSelectedPerformer] = useState<Performer | null>(null);
  const [selectedStage, setSelectedStage] = useState<string | null>(null);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    window.location.reload();
  };

  const handleDealClick = (deal: Deal) => {
    setSelectedDeal(deal);
  };

  const handleCloseDialog = () => {
    setSelectedDeal(null);
  };

  const handlePerformerClick = (performer: Performer) => {
    setSelectedPerformer(performer);
  };

  const handleClosePerformerDialog = () => {
    setSelectedPerformer(null);
  };

  const handleStageClick = (stage: string) => {
    setSelectedStage(stage);
  };

  const handleCloseStageDialog = () => {
    setSelectedStage(null);
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7fa' }}>
      {/* Header */}
      <AppBar position="static" elevation={0} sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 600 }}>
            Sales Pipeline Intelligence Dashboard
          </Typography>
          <IconButton
            color="inherit"
            sx={{ mr: 2 }}
            onClick={() => {
              const element = document.getElementById('activity-feed');
              element?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            <Badge badgeContent={activityFeed.filter(a => a.type === 'alert').length} color="error">
              <Notifications />
            </Badge>
          </IconButton>
          <Chip
            icon={<Person />}
            label="Virgil"
            sx={{ mr: 2, bgcolor: 'rgba(255,255,255,0.2)', color: 'white', fontWeight: 600 }}
          />
          <Button
            color="inherit"
            startIcon={<Logout />}
            onClick={handleLogout}
            sx={{ textTransform: 'none' }}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        {/* Welcome Section */}
        <Box sx={{ mb: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
            Welcome back, Virgil! 👋
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Here's what's happening with your sales pipeline today.
          </Typography>
        </Box>

        {/* Key Metrics Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: '#667eea', mr: 2 }}>
                    <AttachMoney />
                  </Avatar>
                  <Typography variant="body2" color="text.secondary">
                    Total Pipeline
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  ${(pipelineMetrics.totalValue / 1000000).toFixed(2)}M
                </Typography>
                <Typography variant="body2" color="success.main">
                  <TrendingUp sx={{ fontSize: 16, mr: 0.5 }} />
                  +12% from last month
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: '#764ba2', mr: 2 }}>
                    <CheckCircle />
                  </Avatar>
                  <Typography variant="body2" color="text.secondary">
                    Weighted Pipeline
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  ${(pipelineMetrics.weightedPipeline / 1000000).toFixed(2)}M
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {pipelineMetrics.coverageRatio}x coverage ratio
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: '#ff9800', mr: 2 }}>
                    <Warning />
                  </Avatar>
                  <Typography variant="body2" color="text.secondary">
                    At-Risk Deals
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {atRiskDeals.length}
                </Typography>
                <Typography variant="body2" color="warning.main">
                  Requires immediate attention
                </Typography>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ borderRadius: 3, boxShadow: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Avatar sx={{ bgcolor: '#f44336', mr: 2 }}>
                    <Schedule />
                  </Avatar>
                  <Typography variant="body2" color="text.secondary">
                    Stale Deals
                  </Typography>
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  {pipelineMetrics.staleDeals}
                </Typography>
                <Typography variant="body2" color="error.main">
                  No activity in 14+ days
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Deal Health Overview */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12}>
            <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                📊 Deal Health Overview
              </Typography>
              <Grid container spacing={2}>
                {[...recentDeals, ...atRiskDeals].slice(0, 6).map((deal) => {
                  const health = calculateHealthScore(deal);
                  return (
                    <Grid item xs={12} sm={6} md={4} key={deal.id}>
                      <Card
                        onClick={() => handleDealClick(deal)}
                        sx={{
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            transform: 'translateY(-4px)',
                            boxShadow: 4,
                          },
                        }}
                      >
                        <CardContent>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                            <Box sx={{ flexGrow: 1 }}>
                              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                                {deal.name.split(' - ')[0]}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {deal.owner}
                              </Typography>
                            </Box>
                            <Chip
                              icon={<FiberManualRecord sx={{ fontSize: 12 }} />}
                              label={health.label}
                              size="small"
                              sx={{
                                bgcolor: `${health.color}20`,
                                color: health.color,
                                fontWeight: 600,
                                '& .MuiChip-icon': {
                                  color: health.color,
                                },
                              }}
                            />
                          </Box>
                          
                          <Box sx={{ mb: 2 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Health Score
                              </Typography>
                              <Typography variant="caption" sx={{ fontWeight: 600, color: health.color }}>
                                {health.score}/100
                              </Typography>
                            </Box>
                            <LinearProgress
                              variant="determinate"
                              value={health.score}
                              sx={{
                                height: 6,
                                borderRadius: 3,
                                bgcolor: 'rgba(0,0,0,0.1)',
                                '& .MuiLinearProgress-bar': {
                                  bgcolor: health.color,
                                  borderRadius: 3,
                                },
                              }}
                            />
                          </Box>

                          <Divider sx={{ my: 1.5 }} />

                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="caption" color="text.secondary">
                              Value
                            </Typography>
                            <Typography variant="caption" sx={{ fontWeight: 600 }}>
                              ${(deal.value / 1000).toFixed(0)}K
                            </Typography>
                          </Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                            <Typography variant="caption" color="text.secondary">
                              Stage
                            </Typography>
                            <Chip label={deal.stage} size="small" sx={{ height: 20, fontSize: '0.7rem' }} />
                          </Box>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
            </Paper>
          </Grid>
        </Grid>

        {/* Pipeline by Stage */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Pipeline by Stage
              </Typography>
              <Grid container spacing={2}>
                {dealsByStage.map((stage) => (
                  <Grid item xs={12} key={stage.stage}>
                    <Box
                      onClick={() => handleStageClick(stage.stage)}
                      sx={{
                        cursor: 'pointer',
                        p: 2,
                        borderRadius: 2,
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          bgcolor: 'rgba(0,0,0,0.03)',
                          transform: 'translateX(4px)',
                          boxShadow: 2,
                        },
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {stage.stage}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {stage.count} deals • ${(stage.value / 1000).toFixed(0)}K
                        </Typography>
                      </Box>
                      <LinearProgress
                        variant="determinate"
                        value={(stage.value / pipelineMetrics.totalValue) * 100}
                        sx={{
                          height: 10,
                          borderRadius: 5,
                          bgcolor: 'rgba(0,0,0,0.1)',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: stage.color,
                            borderRadius: 5,
                          },
                        }}
                      />
                    </Box>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3, height: '100%' }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Top Performers
              </Typography>
              {topPerformers.map((performer, index) => (
                <Box
                  key={performer.id}
                  onClick={() => handlePerformerClick(performer)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    mb: 2,
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: index === 0 ? 'rgba(102, 126, 234, 0.1)' : 'transparent',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: 'rgba(102, 126, 234, 0.15)',
                      transform: 'translateX(4px)',
                      boxShadow: 2,
                    },
                  }}
                >
                  <Typography sx={{ fontSize: 24, mr: 2 }}>{performer.avatar}</Typography>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {performer.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {performer.deals} deals • ${(performer.value / 1000).toFixed(0)}K
                    </Typography>
                  </Box>
                  <Chip
                    label={`${performer.quota}%`}
                    size="small"
                    sx={{
                      bgcolor: performer.quota >= 80 ? '#4caf50' : performer.quota >= 70 ? '#ff9800' : '#f44336',
                      color: 'white',
                      fontWeight: 600,
                    }}
                  />
                </Box>
              ))}
            </Paper>
          </Grid>
        </Grid>

        {/* At-Risk Deals & Recent Activity */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                ⚠️ At-Risk Deals
              </Typography>
              {atRiskDeals.map((deal) => (
                <Box
                  key={deal.id}
                  onClick={() => handleDealClick(deal)}
                  sx={{
                    p: 2,
                    mb: 2,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'warning.light',
                    bgcolor: 'rgba(255, 152, 0, 0.05)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    '&:hover': {
                      bgcolor: 'rgba(255, 152, 0, 0.1)',
                      transform: 'translateX(4px)',
                      boxShadow: 2,
                    },
                  }}
                >
                  <Typography variant="body1" sx={{ fontWeight: 600, mb: 0.5 }}>
                    {deal.name.split(' - ')[0]}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    ${(deal.value / 1000).toFixed(0)}K • {deal.stage}
                  </Typography>
                  <Chip
                    icon={<Warning />}
                    label={deal.risk}
                    size="small"
                    sx={{ bgcolor: 'warning.light', color: 'warning.dark' }}
                  />
                </Box>
              ))}
            </Paper>
          </Grid>

          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 3 }}>
                Recent Deals
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Deal</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Value</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Stage</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Health</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Prob</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentDeals.map((deal) => {
                      const health = calculateHealthScore(deal);
                      return (
                        <TableRow
                          key={deal.id}
                          hover
                          onClick={() => handleDealClick(deal)}
                          sx={{ cursor: 'pointer' }}
                        >
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>
                              {deal.name.split(' - ')[0]}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {deal.owner}
                            </Typography>
                          </TableCell>
                          <TableCell>${(deal.value / 1000).toFixed(0)}K</TableCell>
                          <TableCell>
                            <Chip label={deal.stage} size="small" />
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center' }}>
                              <FiberManualRecord sx={{ fontSize: 12, color: health.color, mr: 0.5 }} />
                              <Typography variant="caption" sx={{ color: health.color, fontWeight: 600 }}>
                                {health.score}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={`${deal.probability}%`}
                              size="small"
                              sx={{
                                bgcolor: deal.probability >= 80 ? '#4caf50' : deal.probability >= 60 ? '#ff9800' : '#f44336',
                                color: 'white',
                              }}
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          </Grid>
        </Grid>

        {/* Activity Feed */}
        <Grid container spacing={3} sx={{ mb: 4 }} id="activity-feed">
          <Grid item xs={12}>
            <Paper sx={{ p: 3, borderRadius: 3, boxShadow: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Notifications sx={{ mr: 1, color: '#667eea' }} />
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Recent Activity & Notifications
                  </Typography>
                </Box>
                <Chip
                  label={`${activityFeed.filter(a => a.type === 'alert').length} alerts`}
                  size="small"
                  sx={{ bgcolor: '#ff9800', color: 'white', fontWeight: 600 }}
                />
              </Box>

              <Box sx={{ maxHeight: '500px', overflowY: 'auto' }}>
                {activityFeed.map((activity, index) => {
                  const IconComponent = activity.icon;
                  return (
                    <Box
                      key={activity.id}
                      sx={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        p: 2,
                        mb: index < activityFeed.length - 1 ? 2 : 0,
                        borderRadius: 2,
                        bgcolor: activity.type === 'alert' ? 'rgba(255, 152, 0, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                        border: activity.type === 'alert' ? '1px solid rgba(255, 152, 0, 0.3)' : '1px solid transparent',
                        transition: 'all 0.2s ease',
                        '&:hover': {
                          bgcolor: activity.type === 'alert' ? 'rgba(255, 152, 0, 0.1)' : 'rgba(0, 0, 0, 0.04)',
                          transform: 'translateX(4px)',
                          boxShadow: 1,
                        },
                      }}
                    >
                      <Avatar
                        sx={{
                          bgcolor: `${activity.color}20`,
                          color: activity.color,
                          width: 40,
                          height: 40,
                          mr: 2,
                        }}
                      >
                        <IconComponent sx={{ fontSize: 20 }} />
                      </Avatar>
                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 0.5 }}>
                          {activity.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                          {activity.description}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            <Person sx={{ fontSize: 12, mr: 0.5, verticalAlign: 'middle' }} />
                            {activity.user}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            <Update sx={{ fontSize: 12, mr: 0.5, verticalAlign: 'middle' }} />
                            {activity.timestamp}
                          </Typography>
                        </Box>
                      </Box>
                      {activity.type === 'win' && (
                        <Chip
                          label="🎉 Won"
                          size="small"
                          sx={{ bgcolor: '#4caf50', color: 'white', fontWeight: 600 }}
                        />
                      )}
                      {activity.type === 'alert' && (
                        <Chip
                          label="Action Required"
                          size="small"
                          sx={{ bgcolor: '#ff9800', color: 'white', fontWeight: 600 }}
                        />
                      )}
                    </Box>
                  );
                })}
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* AI Chat Assistant */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12}>
            <AIChatPanel />
          </Grid>
        </Grid>

        {/* What-If Scenarios */}
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <WhatIfPanel />
          </Grid>
        </Grid>
      </Container>

      {/* Deal Details Dialog */}
      <Dialog
        open={!!selectedDeal}
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 },
        }}
      >
        {selectedDeal && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                    {selectedDeal.name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedDeal.account}
                  </Typography>
                </Box>
                <IconButton onClick={handleCloseDialog} size="small">
                  <Close />
                </IconButton>
              </Box>
            </DialogTitle>

            <DialogContent>
              {/* Health Score Section */}
              {(() => {
                const health = calculateHealthScore(selectedDeal);
                return (
                  <Paper sx={{ p: 2, mb: 3, bgcolor: `${health.color}10`, border: `2px solid ${health.color}` }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <FiberManualRecord sx={{ color: health.color, mr: 1, fontSize: 20 }} />
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          Deal Health: {health.label}
                        </Typography>
                      </Box>
                      <Chip
                        label={`${health.score}/100`}
                        sx={{
                          bgcolor: health.color,
                          color: 'white',
                          fontWeight: 700,
                          fontSize: '1rem',
                        }}
                      />
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={health.score}
                      sx={{
                        height: 10,
                        borderRadius: 5,
                        mb: 2,
                        bgcolor: 'rgba(0,0,0,0.1)',
                        '& .MuiLinearProgress-bar': {
                          bgcolor: health.color,
                          borderRadius: 5,
                        },
                      }}
                    />
                    <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
                      Health Factors:
                    </Typography>
                    <Box component="ul" sx={{ m: 0, pl: 2 }}>
                      {health.factors.map((factor, index) => (
                        <Typography key={index} component="li" variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                          {factor}
                        </Typography>
                      ))}
                    </Box>
                  </Paper>
                );
              })()}

              {/* Key Metrics */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#667eea' }}>
                      ${(selectedDeal.value / 1000).toFixed(0)}K
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Deal Value
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#764ba2' }}>
                      {selectedDeal.probability}%
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Probability
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Chip
                      label={selectedDeal.stage}
                      sx={{
                        fontWeight: 600,
                        bgcolor: '#667eea',
                        color: 'white',
                      }}
                    />
                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                      Stage
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="body1" sx={{ fontWeight: 700 }}>
                      {new Date(selectedDeal.closeDate).toLocaleDateString()}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Close Date
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Deal Information */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Deal Information
              </Typography>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Person sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Owner
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedDeal.owner}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Business sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Region
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedDeal.region}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <TrendingUp sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Product Line
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedDeal.productLine}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <CalendarToday sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Created
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {new Date(selectedDeal.createdDate).toLocaleDateString()}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Notes */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Notes
              </Typography>
              <Paper sx={{ p: 2, bgcolor: '#f5f5f5', mb: 3 }}>
                <Typography variant="body2">{selectedDeal.notes}</Typography>
              </Paper>

              {/* Recent Activity */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Recent Activity
              </Typography>
              {selectedDeal.activities.map((activity, index) => (
                <Box
                  key={index}
                  sx={{
                    display: 'flex',
                    mb: 2,
                    p: 2,
                    borderRadius: 2,
                    bgcolor: '#f5f5f5',
                  }}
                >
                  <Avatar
                    sx={{
                      bgcolor:
                        activity.type === 'call'
                          ? '#4caf50'
                          : activity.type === 'email'
                          ? '#2196f3'
                          : '#ff9800',
                      mr: 2,
                      width: 40,
                      height: 40,
                    }}
                  >
                    {activity.type === 'call' ? (
                      <Phone />
                    ) : activity.type === 'email' ? (
                      <Email />
                    ) : (
                      <Event />
                    )}
                  </Avatar>
                  <Box sx={{ flexGrow: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                        {activity.type}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(activity.date).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="text.secondary">
                      {activity.note}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </DialogContent>

            <DialogActions sx={{ p: 3, pt: 0 }}>
              <Button onClick={handleCloseDialog} variant="outlined" sx={{ textTransform: 'none' }}>
                Close
              </Button>
              <Button
                variant="contained"
                sx={{
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                Edit Deal
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Performer Details Dialog */}
      <Dialog
        open={!!selectedPerformer}
        onClose={handleClosePerformerDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 },
        }}
      >
        {selectedPerformer && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Typography sx={{ fontSize: 48, mr: 2 }}>{selectedPerformer.avatar}</Typography>
                  <Box>
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                      {selectedPerformer.name}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedPerformer.role} • {selectedPerformer.region} Region
                    </Typography>
                  </Box>
                </Box>
                <IconButton onClick={handleClosePerformerDialog} size="small">
                  <Close />
                </IconButton>
              </Box>
            </DialogTitle>

            <DialogContent>
              {/* Performance Metrics */}
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#667eea' }}>
                      {selectedPerformer.quota}%
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Quota Attainment
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#764ba2' }}>
                      ${(selectedPerformer.value / 1000).toFixed(0)}K
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Total Pipeline
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#4caf50' }}>
                      {selectedPerformer.dealsWon}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Deals Won
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#f5f5f5' }}>
                    <Typography variant="h5" sx={{ fontWeight: 700, color: '#ff9800' }}>
                      ${(selectedPerformer.avgDealSize / 1000).toFixed(0)}K
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Avg Deal Size
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Contact Information */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Contact Information
              </Typography>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Email sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Email
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedPerformer.email}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.5 }}>
                    <Phone sx={{ mr: 1, color: 'text.secondary', fontSize: 20 }} />
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Phone
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedPerformer.phone}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Activity Metrics */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Activity Metrics (This Quarter)
              </Typography>
              <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid item xs={4}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#e8f5e9' }}>
                    <Phone sx={{ fontSize: 32, color: '#4caf50', mb: 1 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {selectedPerformer.activities.calls}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Calls Made
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={4}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#e3f2fd' }}>
                    <Email sx={{ fontSize: 32, color: '#2196f3', mb: 1 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {selectedPerformer.activities.emails}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Emails Sent
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={4}>
                  <Paper sx={{ p: 2, textAlign: 'center', bgcolor: '#fff3e0' }}>
                    <Event sx={{ fontSize: 32, color: '#ff9800', mb: 1 }} />
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {selectedPerformer.activities.meetings}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Meetings Held
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              <Divider sx={{ my: 2 }} />

              {/* Recent Wins */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Recent Wins
              </Typography>
              <TableContainer component={Paper} sx={{ mb: 3, bgcolor: '#f5f5f5' }}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Company</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Value</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {selectedPerformer.recentWins.map((win, index) => (
                      <TableRow key={index}>
                        <TableCell>{win.name}</TableCell>
                        <TableCell>${(win.value / 1000).toFixed(0)}K</TableCell>
                        <TableCell>{new Date(win.date).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              {/* Strengths */}
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Key Strengths
              </Typography>
              <Paper sx={{ p: 2, bgcolor: '#f5f5f5' }}>
                <Typography variant="body2">{selectedPerformer.strengths}</Typography>
              </Paper>
            </DialogContent>

            <DialogActions sx={{ p: 3, pt: 0 }}>
              <Button onClick={handleClosePerformerDialog} variant="outlined" sx={{ textTransform: 'none' }}>
                Close
              </Button>
              <Button
                variant="contained"
                sx={{
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                View Full Profile
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Stage Details Dialog */}
      <Dialog
        open={!!selectedStage}
        onClose={handleCloseStageDialog}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: { borderRadius: 3 },
        }}
      >
        {selectedStage && (
          <>
            <DialogTitle sx={{ pb: 1 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, mb: 0.5 }}>
                    {selectedStage} Stage
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {dealsByStageDetails[selectedStage as keyof typeof dealsByStageDetails]?.length || 0} deals in this stage
                  </Typography>
                </Box>
                <IconButton onClick={handleCloseStageDialog} size="small">
                  <Close />
                </IconButton>
              </Box>
            </DialogTitle>

            <DialogContent>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 600 }}>Deal Name</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Value</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>Owner</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {selectedStage === 'Closed Won' ? 'Closed Date' : 'Days in Stage'}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {selectedStage === 'Closed Won' ? 'Deal Cycle' : 'Next Action'}
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {dealsByStageDetails[selectedStage as keyof typeof dealsByStageDetails]?.map((deal: any, index: number) => (
                      <TableRow key={index} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {deal.name}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={`$${(deal.value / 1000).toFixed(0)}K`}
                            size="small"
                            sx={{ bgcolor: '#e3f2fd', color: '#1976d2', fontWeight: 600 }}
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{deal.owner}</Typography>
                        </TableCell>
                        <TableCell>
                          {selectedStage === 'Closed Won' ? (
                            <Typography variant="body2">{deal.closedDate}</Typography>
                          ) : (
                            <Chip
                              label={`${deal.daysInStage} days`}
                              size="small"
                              sx={{
                                bgcolor: deal.daysInStage > 20 ? '#ffebee' : deal.daysInStage > 10 ? '#fff3e0' : '#e8f5e9',
                                color: deal.daysInStage > 20 ? '#c62828' : deal.daysInStage > 10 ? '#e65100' : '#2e7d32',
                                fontWeight: 600,
                              }}
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          {selectedStage === 'Closed Won' ? (
                            <Chip
                              label={`${deal.dealCycle} days`}
                              size="small"
                              sx={{ bgcolor: '#e8f5e9', color: '#2e7d32', fontWeight: 600 }}
                            />
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              {deal.nextAction}
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </DialogContent>

            <DialogActions sx={{ p: 3, pt: 0 }}>
              <Button onClick={handleCloseStageDialog} variant="outlined" sx={{ textTransform: 'none' }}>
                Close
              </Button>
              <Button
                variant="contained"
                sx={{
                  textTransform: 'none',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                Export to CSV
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};

export default DashboardPage;
