import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  TextField,
  IconButton,
  Avatar,
  Chip,
  CircularProgress,
} from '@mui/material';
import { Send, SmartToy, Person } from '@mui/icons-material';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import ReactMarkdown from 'react-markdown';

interface Message {
  id: number;
  type: 'user' | 'ai';
  text: string;
  chart?: {
    type: 'bar' | 'line' | 'pie';
    data: any[];
    title: string;
  };
  timestamp: Date;
}

const COLORS = ['#667eea', '#764ba2', '#4caf50', '#ff9800', '#f44336', '#2196f3'];

// Simulated AI responses based on keywords
const generateAIResponse = (question: string): Omit<Message, 'id' | 'timestamp'> => {
  const lowerQuestion = question.toLowerCase();

  // Pipeline overview questions
  if (lowerQuestion.includes('pipeline') && (lowerQuestion.includes('overview') || lowerQuestion.includes('summary'))) {
    return {
      type: 'ai',
      text: `Here's an overview of your sales pipeline:

- **Total Pipeline Value**: $2.45M
- **Weighted Pipeline**: $1.47M (60% of total)
- **Coverage Ratio**: 2.45x
- **Active Deals**: 35 across all stages
- **At-Risk Deals**: 3 requiring immediate attention
- **Stale Deals**: 8 with no activity in 14+ days

Your pipeline is healthy with strong coverage. However, I recommend focusing on the 8 stale deals to prevent them from becoming at-risk.`,
      chart: {
        type: 'bar',
        title: 'Deals by Pipeline Stage',
        data: [
          { stage: 'Prospecting', count: 12, value: 450 },
          { stage: 'Qualification', count: 8, value: 380 },
          { stage: 'Proposal', count: 6, value: 520 },
          { stage: 'Negotiation', count: 4, value: 680 },
          { stage: 'Closed Won', count: 5, value: 420 },
        ],
      },
    };
  }

  // At-risk deals questions
  if (lowerQuestion.includes('at-risk') || lowerQuestion.includes('at risk') || lowerQuestion.includes('risk')) {
    return {
      type: 'ai',
      text: `I've identified 3 deals that are currently at-risk:

### 1. Acme Corp - Enterprise License ($125K) - Owner: KJ
- **Risk**: No activity in 18 days
- **Recommendation**: Immediate re-engagement required

### 2. TechCo - Cloud Migration ($89K)
- **Risk**: Close date pushed 3 times
- **Recommendation**: Reassess timeline and budget commitment

### 3. Global Systems - Integration ($156K)
- **Risk**: Engagement score declined 35%
- **Recommendation**: Schedule executive alignment meeting

**Total at-risk value**: $370K. These deals need immediate attention to prevent loss.`,
      chart: {
        type: 'pie',
        title: 'At-Risk Deals by Risk Factor',
        data: [
          { name: 'No Activity', value: 125, deals: 1 },
          { name: 'Date Pushed', value: 89, deals: 1 },
          { name: 'Low Engagement', value: 156, deals: 1 },
        ],
      },
    };
  }

  // Top performers questions
  if (lowerQuestion.includes('top') && (lowerQuestion.includes('performer') || lowerQuestion.includes('rep') || lowerQuestion.includes('sales'))) {
    return {
      type: 'ai',
      text: `Your top performers this quarter are:

### 1. Dani Hill - 95% quota attainment 🌟
- 15 active deals worth $750K
- 10 deals won, avg deal size $50K
- **Strength**: Outstanding C-level relationships & exceptional closer

### 2. Sarah Johnson - 85% quota attainment
- 12 active deals worth $580K
- 8 deals won, avg deal size $48K
- **Strength**: C-level relationships

### 3. Michael Chen - 78% quota attainment
- 10 active deals worth $520K
- 6 deals won, avg deal size $52K
- **Strength**: Cloud solutions expert

Dani Hill is leading the team with exceptional performance this quarter.`,
      chart: {
        type: 'bar',
        title: 'Quota Attainment by Rep',
        data: [
          { name: 'Dani H.', quota: 95, target: 100 },
          { name: 'Sarah J.', quota: 85, target: 100 },
          { name: 'Michael C.', quota: 78, target: 100 },
          { name: 'Emily R.', quota: 72, target: 100 },
        ],
      },
    };
  }

  // Forecast questions
  if (lowerQuestion.includes('forecast') || lowerQuestion.includes('predict') || lowerQuestion.includes('revenue')) {
    return {
      type: 'ai',
      text: `Based on current pipeline data, here's your 90-day revenue forecast:

- **Best Case**: $1.85M (deals with 70%+ probability)
- **Most Likely**: $1.47M (weighted pipeline)
- **Commit**: $1.12M (deals with 90%+ probability)
- **Quota**: $1.0M

You're currently at **147% of quota** for the most likely scenario. The forecast shows strong momentum with 4 high-probability deals in negotiation stage worth $680K combined.

> **Key insight**: If you close the 3 at-risk deals ($370K), you could reach $1.84M, exceeding your best case scenario.`,
      chart: {
        type: 'line',
        title: 'Revenue Forecast Trend (30 Days)',
        data: [
          { day: 'Week 1', bestCase: 1.65, mostLikely: 1.32, commit: 0.98 },
          { day: 'Week 2', bestCase: 1.72, mostLikely: 1.38, commit: 1.04 },
          { day: 'Week 3', bestCase: 1.78, mostLikely: 1.42, commit: 1.08 },
          { day: 'Week 4', bestCase: 1.85, mostLikely: 1.47, commit: 1.12 },
        ],
      },
    };
  }

  // Conversion rate questions
  if (lowerQuestion.includes('conversion') || lowerQuestion.includes('win rate')) {
    return {
      type: 'ai',
      text: `Here are your pipeline conversion rates:

- **Prospecting → Qualification**: 67% (8 of 12 deals)
- **Qualification → Proposal**: 75% (6 of 8 deals)
- **Proposal → Negotiation**: 67% (4 of 6 deals)
- **Negotiation → Closed Won**: 80% (estimated based on probability)

**Overall win rate**: 40% from prospecting to closed won

### Insights:
- Your strongest conversion is from Negotiation to Closed (80%)
- **Opportunity**: Improve Prospecting → Qualification (currently 67%)
- **Recommendation**: Implement better qualification criteria to focus on high-quality leads`,
      chart: {
        type: 'bar',
        title: 'Stage Conversion Rates',
        data: [
          { stage: 'Prospect→Qual', rate: 67 },
          { stage: 'Qual→Proposal', rate: 75 },
          { stage: 'Proposal→Negot', rate: 67 },
          { stage: 'Negot→Closed', rate: 80 },
        ],
      },
    };
  }

  // Regional performance questions
  if (lowerQuestion.includes('region') || lowerQuestion.includes('east') || lowerQuestion.includes('west') || lowerQuestion.includes('central')) {
    return {
      type: 'ai',
      text: `Regional performance breakdown:

### East Region: $1.15M pipeline (42%)
- 16 deals, avg size $72K
- Top performer: Dani Hill 🌟

### West Region: $850K pipeline (31%)
- 12 deals, avg size $71K
- Top performer: Michael Chen

### Central Region: $620K pipeline (27%)
- 9 deals, avg size $69K
- Top performer: Emily Rodriguez

East region is leading in total value with Dani Hill driving exceptional performance. **East region has the highest close rate at 62%**.`,
      chart: {
        type: 'pie',
        title: 'Pipeline Value by Region',
        data: [
          { name: 'East', value: 980 },
          { name: 'West', value: 850 },
          { name: 'Central', value: 620 },
        ],
      },
    };
  }

  // Deal velocity questions
  if (lowerQuestion.includes('velocity') || lowerQuestion.includes('cycle') || lowerQuestion.includes('time')) {
    return {
      type: 'ai',
      text: `Sales cycle and deal velocity analysis:

- **Average Sales Cycle**: 68 days from prospecting to close
- **Fastest Stage**: Negotiation → Closed (12 days avg)
- **Slowest Stage**: Qualification → Proposal (22 days avg)

### Stage breakdown:
- Prospecting: 18 days average
- Qualification: 22 days average
- Proposal: 16 days average
- Negotiation: 12 days average

**Recommendation**: Focus on accelerating the Qualification stage. Consider implementing automated qualification scoring to move deals faster.`,
      chart: {
        type: 'bar',
        title: 'Average Days per Stage',
        data: [
          { stage: 'Prospecting', days: 18 },
          { stage: 'Qualification', days: 22 },
          { stage: 'Proposal', days: 16 },
          { stage: 'Negotiation', days: 12 },
        ],
      },
    };
  }

  // Default response
  return {
    type: 'ai',
    text: `I can help you analyze your sales pipeline! Here are some questions you can ask me:

- "Show me a pipeline overview"
- "What deals are at-risk?"
- "Who are the top performers?"
- "What's the revenue forecast?"
- "Show me conversion rates"
- "How is each region performing?"
- "What's our deal velocity?"

I can provide detailed insights and visualizations for any of these topics. What would you like to know?`,
  };
};

const AIChatPanel: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      type: 'ai',
      text: 'Hello! I\'m your AI Sales Assistant powered by Amazon Bedrock. I can help you analyze your sales pipeline, identify trends, and provide actionable insights. What would you like to know?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [height, setHeight] = useState(600);
  const [isResizing, setIsResizing] = useState(false);

  const handleSend = () => {
    if (!input.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: messages.length + 1,
      type: 'user',
      text: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Simulate AI processing delay
    setTimeout(() => {
      const aiResponse = generateAIResponse(input);
      const aiMessage: Message = {
        id: messages.length + 2,
        ...aiResponse,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
      setIsLoading(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    const startY = e.clientY;
    const startHeight = height;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaY = moveEvent.clientY - startY;
      const newHeight = Math.max(300, Math.min(900, startHeight + deltaY));
      setHeight(newHeight);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const renderChart = (chart: Message['chart']) => {
    if (!chart) return null;

    if (chart.type === 'bar') {
      return (
        <Box sx={{ mt: 2, mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {chart.title}
          </Typography>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={chart.data[0].stage ? 'stage' : chart.data[0].name ? 'name' : 'day'} />
              <YAxis />
              <Tooltip />
              <Legend />
              {chart.data[0].count !== undefined && <Bar dataKey="count" fill="#667eea" name="Deals" />}
              {chart.data[0].value !== undefined && <Bar dataKey="value" fill="#764ba2" name="Value ($K)" />}
              {chart.data[0].quota !== undefined && <Bar dataKey="quota" fill="#4caf50" name="Quota %" />}
              {chart.data[0].rate !== undefined && <Bar dataKey="rate" fill="#2196f3" name="Rate %" />}
              {chart.data[0].days !== undefined && <Bar dataKey="days" fill="#ff9800" name="Days" />}
            </BarChart>
          </ResponsiveContainer>
        </Box>
      );
    }

    if (chart.type === 'line') {
      return (
        <Box sx={{ mt: 2, mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {chart.title}
          </Typography>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="bestCase" stroke="#4caf50" name="Best Case ($M)" strokeWidth={2} />
              <Line type="monotone" dataKey="mostLikely" stroke="#667eea" name="Most Likely ($M)" strokeWidth={2} />
              <Line type="monotone" dataKey="commit" stroke="#f44336" name="Commit ($M)" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Box>
      );
    }

    if (chart.type === 'pie') {
      return (
        <Box sx={{ mt: 2, mb: 2 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {chart.title}
          </Typography>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={chart.data}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.name}: $${entry.value}K`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {chart.data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Box>
      );
    }

    return null;
  };

  return (
    <Paper
      sx={{
        height: `${height}px`,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 3,
        overflow: 'hidden',
        cursor: isResizing ? 'ns-resize' : 'default',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          p: 2,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <SmartToy sx={{ mr: 1 }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              AI Sales Assistant
            </Typography>
            <Typography variant="caption">Powered by Amazon Bedrock</Typography>
          </Box>
        </Box>
      </Box>

      {/* Messages */}
      <Box
        sx={{
          flexGrow: 1,
          overflowY: 'auto',
          p: 2,
          bgcolor: '#f5f7fa',
        }}
      >
        {messages.map((message) => (
          <Box
            key={message.id}
            sx={{
              display: 'flex',
              justifyContent: message.type === 'user' ? 'flex-end' : 'flex-start',
              mb: 2,
            }}
          >
            {message.type === 'ai' && (
              <Avatar sx={{ bgcolor: '#667eea', mr: 1, mt: 0.5 }}>
                <SmartToy />
              </Avatar>
            )}
            <Box sx={{ maxWidth: '75%' }}>
              <Paper
                sx={{
                  p: 2,
                  bgcolor: message.type === 'user' ? '#667eea' : 'white',
                  color: message.type === 'user' ? 'white' : 'text.primary',
                  borderRadius: 2,
                  textAlign: 'left',
                  '& h1, & h2, & h3': {
                    marginTop: '0.5em',
                    marginBottom: '0.5em',
                    fontWeight: 600,
                    textAlign: 'left',
                  },
                  '& h3': {
                    fontSize: '1.1rem',
                  },
                  '& ul, & ol': {
                    marginTop: '0.5em',
                    marginBottom: '0.5em',
                    paddingLeft: '1.5em',
                    textAlign: 'left',
                  },
                  '& li': {
                    marginBottom: '0.25em',
                    textAlign: 'left',
                  },
                  '& p': {
                    marginTop: '0.5em',
                    marginBottom: '0.5em',
                    textAlign: 'left',
                  },
                  '& strong': {
                    fontWeight: 600,
                  },
                  '& blockquote': {
                    borderLeft: '4px solid #667eea',
                    paddingLeft: '1em',
                    marginLeft: 0,
                    fontStyle: 'italic',
                    color: message.type === 'user' ? 'rgba(255,255,255,0.9)' : 'text.secondary',
                    textAlign: 'left',
                  },
                }}
              >
                {message.type === 'user' ? (
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', textAlign: 'left' }}>
                    {message.text}
                  </Typography>
                ) : (
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => (
                        <Typography variant="body2" component="p" sx={{ mb: 1, textAlign: 'left' }}>
                          {children}
                        </Typography>
                      ),
                      li: ({ children }) => (
                        <Typography variant="body2" component="li" sx={{ textAlign: 'left' }}>
                          {children}
                        </Typography>
                      ),
                      h3: ({ children }) => (
                        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600, mt: 1, mb: 0.5, textAlign: 'left' }}>
                          {children}
                        </Typography>
                      ),
                      strong: ({ children }) => (
                        <Box component="strong" sx={{ fontWeight: 600 }}>
                          {children}
                        </Box>
                      ),
                    }}
                  >
                    {message.text}
                  </ReactMarkdown>
                )}
                {message.chart && renderChart(message.chart)}
              </Paper>
              <Typography variant="caption" color="text.secondary" sx={{ ml: 1, mt: 0.5, display: 'block' }}>
                {message.timestamp.toLocaleTimeString()}
              </Typography>
            </Box>
            {message.type === 'user' && (
              <Avatar sx={{ bgcolor: '#764ba2', ml: 1, mt: 0.5 }}>
                <Person />
              </Avatar>
            )}
          </Box>
        ))}
        {isLoading && (
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <Avatar sx={{ bgcolor: '#667eea', mr: 1 }}>
              <SmartToy />
            </Avatar>
            <Paper sx={{ p: 2, borderRadius: 2 }}>
              <CircularProgress size={20} />
              <Typography variant="body2" sx={{ ml: 2, display: 'inline' }}>
                Analyzing...
              </Typography>
            </Paper>
          </Box>
        )}
      </Box>

      {/* Input */}
      <Box sx={{ p: 2, bgcolor: 'white', borderTop: '1px solid #e0e0e0' }}>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <TextField
            fullWidth
            placeholder="Ask me about your sales pipeline..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            variant="outlined"
            size="small"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
              },
            }}
          />
          <IconButton
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            sx={{
              bgcolor: '#667eea',
              color: 'white',
              '&:hover': {
                bgcolor: '#5568d3',
              },
              '&:disabled': {
                bgcolor: '#e0e0e0',
              },
            }}
          >
            <Send />
          </IconButton>
        </Box>
        <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {['Pipeline overview', 'At-risk deals', 'Top performers', 'Revenue forecast'].map((suggestion) => (
            <Chip
              key={suggestion}
              label={suggestion}
              size="small"
              onClick={() => setInput(suggestion)}
              sx={{ cursor: 'pointer' }}
            />
          ))}
        </Box>
      </Box>

      {/* Resize Handle */}
      <Box
        onMouseDown={handleMouseDown}
        sx={{
          height: '8px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          cursor: 'ns-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          '&:hover': {
            background: 'linear-gradient(135deg, #5568d3 0%, #6a3f8f 100%)',
          },
        }}
      >
        <Box
          sx={{
            width: '40px',
            height: '3px',
            bgcolor: 'rgba(255,255,255,0.5)',
            borderRadius: '2px',
          }}
        />
      </Box>
    </Paper>
  );
};

export default AIChatPanel;
