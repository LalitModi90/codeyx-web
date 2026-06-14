"use client";
import React, { useState } from 'react';
import {
  MapPin, Link2, Github, Twitter, Linkedin, Briefcase, Edit3,
  Code2, Trophy, FolderGit2, Star, Target, Shield, Flame, Crown, Gem,
  ChevronDown, ExternalLink, X, Check, CheckCircle2, Camera, Instagram, Mail, Copy, Search, Sparkles, GitFork, Layers, MessageSquare, Loader2, Zap, Rocket
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import TopNavbar from '@/components/shared/TopNavbar'; // Assuming this exists
import { useUser, useClerk, useAuth } from '@clerk/nextjs';
import { profileService } from '@/services/profile.service';
import { platformService } from '@/services/platform.service';
import { projectService } from '@/services/project.service';
import { useSocket } from '@/hooks/useSocket';
import AddUniversityModal from '@/components/AddUniversityModal';
import ActivityHeatmap from '@/components/dashboard/ActivityHeatmap';

const getLanguageColor = (lang: string) => {
  const cleanLang = lang.trim().toLowerCase();
  const m: Record<string, string> = {
    typescript: '#3178c6', javascript: '#f1e05a', python: '#3572A5',
    go: '#00ADD8', java: '#b07219', 'c++': '#f34b7d', rust: '#dea584',
    html: '#e34c26', css: '#563d7c', vue: '#41b883', ruby: '#701516',
    'c#': '#178600', dart: '#00B4AB', shell: '#89e051', swift: '#fa7343',
    react: '#61dafb', 'next.js': '#000000', 'tailwind css': '#38bdf8',
    'node.js': '#339933', express: '#000000', mongodb: '#47A248',
    graphql: '#e10098', docker: '#2496ed', aws: '#FF9900',
    scss: '#c6538c', less: '#1d365d', php: '#4F5D95', kotlin: '#A97BFF',
    svelte: '#ff3e00', 'vue.js': '#41b883', angular: '#dd1b16',
  };
  return m[cleanLang] || '#8b949e';
};

const mockFollowersList: any[] = [];
const mockFollowingList: any[] = [];
export default function PublicProfilePage() {
  const params = useParams();
  const { user, isLoaded } = useUser();
  const { getToken } = useAuth();
  const urlUsername = params?.username as string | undefined;

  const targetUserId = urlUsername && urlUsername.startsWith('user_') ? urlUsername : (isLoaded && user ? user.id : '');
  const isOwnProfile = !urlUsername || urlUsername === (isLoaded && user ? user.id : '') || urlUsername === 'aryan_singh';

  const allMockUsers = [...mockFollowersList, ...mockFollowingList];
  const foundUser = urlUsername && !urlUsername.startsWith('user_') ? allMockUsers.find(u => u.username === urlUsername) : null;

  const [isPublic, setIsPublic] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isManagingSkills, setIsManagingSkills] = useState(false);
  const [isViewingAchievements, setIsViewingAchievements] = useState(false);
  const [isViewingCourses, setIsViewingCourses] = useState(false);
  const [isManagingCourses, setIsManagingCourses] = useState(false);
  const [isViewingProjects, setIsViewingProjects] = useState(false);
  const [isManagingProjects, setIsManagingProjects] = useState(false);
  const [expandedProjects, setExpandedProjects] = useState<string[]>([]);
  const [usernameError, setUsernameError] = useState('');
  const [usernameSuggestions, setUsernameSuggestions] = useState<string[]>([]);
  const [isCheckingUsername, setIsCheckingUsername] = useState(false);

  // Ratings & project detail modal states
  const [selectedProject, setSelectedProject] = useState<any | null>(null);
  const [userRating, setUserRating] = useState<number>(5);
  const [userComment, setUserComment] = useState<string>('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingError, setRatingError] = useState('');

  const getAverageRating = (ratingsList: any[]) => {
    if (!ratingsList || ratingsList.length === 0) return 0;
    const sum = ratingsList.reduce((acc, r) => acc + r.rating, 0);
    return (sum / ratingsList.length).toFixed(1);
  };

  const handleRateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !selectedProject._id) {
      alert("This project doesn't have a valid ID.");
      return;
    }
    setRatingSubmitting(true);
    setRatingError('');
    try {
      const res = await projectService.addProjectRating(selectedProject._id, {
        rating: userRating,
        comment: userComment,
        username: user?.username || user?.fullName || 'Anonymous',
        userAvatar: user?.imageUrl || ''
      });

      const updatedProj = res.data;
      await loadDynamicData();

      // Update selected project state
      setSelectedProject((prev: any) => ({
        ...prev,
        ratings: updatedProj.ratings
      }));
      setUserComment('');
      setUserRating(5);
    } catch (err: any) {
      console.error('Failed to submit rating:', err);
      setRatingError(err.response?.data?.message || 'Failed to submit rating. Please try again.');
    } finally {
      setRatingSubmitting(false);
    }
  };

  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const [selectedHeatmapPlatform, setSelectedHeatmapPlatform] = useState('all');
  const [followersSearch, setFollowersSearch] = useState('');
  const [followingSearch, setFollowingSearch] = useState('');
  const [visibleFollowers, setVisibleFollowers] = useState(6);
  const [visibleFollowing, setVisibleFollowing] = useState(6);
  const [followersList, setFollowersList] = useState(mockFollowersList);
  const [followingList, setFollowingList] = useState(mockFollowingList);
  const [lastUsernameChange, setLastUsernameChange] = useState<Date | null>(null);
  const { openUserProfile, openSignIn } = useClerk();
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [isFollowingProfile, setIsFollowingProfile] = useState(foundUser ? foundUser.isFollowing : false);
  const socket = useSocket();

  const [colleges, setColleges] = useState<any[]>([]);
  const [loadingColleges, setLoadingColleges] = useState(false);
  const [collegeInput, setCollegeInput] = useState('');
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [isSavingCollege, setIsSavingCollege] = useState(false);
  const [isAddingNewUni, setIsAddingNewUni] = useState(false);
  
  const [showAddUniModal, setShowAddUniModal] = useState(false);
  const [reqUniName, setReqUniName] = useState('');
  const [reqCity, setReqCity] = useState('');
  const [reqState, setReqState] = useState('');
  const [reqCountry, setReqCountry] = useState('India');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  React.useEffect(() => {
    const fetchColleges = async () => {
      setLoadingColleges(true);
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005/api'}/universities?query=${encodeURIComponent(collegeInput)}`);
        const data = await res.json();
        if (data.success) {
          setColleges(data.data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingColleges(false);
      }
    };

    if (!collegeInput.trim()) {
      setColleges([]);
      return;
    }

    const delay = setTimeout(fetchColleges, 300);
    return () => clearTimeout(delay);
  }, [collegeInput]);



  const handleSaveCollege = async (selectedName: string) => {
    setIsSavingCollege(true);
    try {
      await profileService.updateProfile({ college: selectedName });
      setProfile(prev => ({ ...prev, college: selectedName }));
      setCollegeInput('');
      setShowCollegeDropdown(false);
    } catch (err) {
      alert("Failed to update college. Please try again.");
    } finally {
      setIsSavingCollege(false);
    }
  };

  const handleRequestUniversity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqUniName.trim()) return alert("University name is required");
    
    setIsSubmittingRequest(true);
    try {
      const token = await getToken();
      const uniRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005/api'}/universities`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: reqUniName.trim(),
          city: reqCity.trim(),
          state: reqState.trim(),
          country: reqCountry.trim()
        })
      });
      const uniData = await uniRes.json();
      
      if (!uniData.success) {
        alert(uniData.message || "Failed to submit request.");
        return;
      }

      // Successfully requested. Now update profile to "Pending Approval: "
      const savedName = `Pending Approval: ${uniData.data.name}`;
      await profileService.updateProfile({ college: savedName });
      setProfile(prev => ({ ...prev, college: savedName }));
      
      setShowAddUniModal(false);
      setReqUniName('');
      setReqCity('');
      setReqState('');
      setReqCountry('India');
      alert("Request submitted successfully! It is pending admin approval.");
    } catch (err) {
      console.error(err);
      alert("Failed to submit request.");
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const [profile, setProfile] = useState({
    clerkId: '',
    name: foundUser ? foundUser.name : '',
    username: foundUser ? foundUser.username : '',
    location: '',
    github: '',
    bio: '',
    about: '',
    college: '',
    degree: '',
    branch: '',
    jobRole: '',
    year: '',
    email: '',
    portfolio: '',
    linkedin: '',
    twitter: '',
    instagram: '',
    verificationStatus: 'UNVERIFIED_STUDENT'
  });

  React.useEffect(() => {
    if (isEditing) {
      setCollegeInput(profile.college && profile.college !== 'Add College' && profile.college !== '—' ? profile.college : '');
    }
  }, [isEditing, profile.college]);

  const isCollegeRejected = isOwnProfile && profile.college && profile.college.startsWith('Rejected:');
  const rejectedCollegeName = isCollegeRejected ? profile.college.replace('Rejected:', '').trim() : '';

  const [overallStats, setOverallStats] = useState({
    problems: 0,
    contests: 0,
    projects: 0,
    points: 0,
    rank: 0,
    developerRank: 0,
    percentile: '—'
  });

  React.useEffect(() => {
    if (!profile.username || isOwnProfile) return;
    try {
      const savedFollowing = localStorage.getItem('codeyx_following_list');
      if (savedFollowing) {
        const currentFollowing = JSON.parse(savedFollowing);
        if (Array.isArray(currentFollowing)) {
          const isFollowing = currentFollowing.some((u: any) => u.username?.toLowerCase() === profile.username.toLowerCase());
          setIsFollowingProfile(isFollowing);
        }
      }
    } catch (e) {
      console.error('Error initializing follow state:', e);
    }
  }, [profile.username, isOwnProfile]);

  React.useEffect(() => {
    if (!profile.username || isOwnProfile) return;

    try {
      const savedFollowing = localStorage.getItem('codeyx_following_list');
      let currentFollowing = savedFollowing ? JSON.parse(savedFollowing) : [];
      if (!Array.isArray(currentFollowing)) currentFollowing = [];

      const exists = currentFollowing.some((u: any) => u.username?.toLowerCase() === profile.username.toLowerCase());

      if (isFollowingProfile && !exists) {
        currentFollowing.push({
          name: profile.name,
          username: profile.username,
          image: profileImage || '',
          role: 'Awesome Developer',
          isFollowing: true
        });
        localStorage.setItem('codeyx_following_list', JSON.stringify(currentFollowing));
      } else if (!isFollowingProfile && exists) {
        currentFollowing = currentFollowing.filter((u: any) => u.username?.toLowerCase() !== profile.username.toLowerCase());
        localStorage.setItem('codeyx_following_list', JSON.stringify(currentFollowing));
      }
    } catch (e) {
      console.error('Error saving follow state:', e);
    }
  }, [isFollowingProfile, profile.username, profile.name, profileImage, isOwnProfile]);

  // Listen for realtime profile updates from other sessions
  React.useEffect(() => {
    if (socket && user?.id) {
      socket.on('profile.updated', (newProfile) => {
        setProfile((prev) => ({ ...prev, ...newProfile }));
        if (newProfile.skills && Array.isArray(newProfile.skills)) {
          const colors = ['orange', 'blue', 'emerald', 'purple', 'rose', 'cyan'];
          const mappedSkills = newProfile.skills.map((s: string, i: number) => ({
            name: s,
            level: 'Intermediate',
            color: colors[i % colors.length]
          }));
          setSkills(mappedSkills);
        }
      });
    }
    return () => {
      socket?.off('profile.updated');
    }
  }, [socket, user?.id]);

  React.useEffect(() => {
    if (isOwnProfile && isLoaded && user) {
      setProfile(prev => {
        const isMockUsername = !prev.username || prev.username === 'aryan_singh';
        const defaultUsername = user.primaryEmailAddress?.emailAddress?.split('@')[0] || user.firstName?.toLowerCase() || prev.username;
        const savedUsername = localStorage.getItem('codeyx_username');
        const finalUsername = isMockUsername ? (savedUsername || user.username || defaultUsername) : prev.username;

        return {
          ...prev,
          clerkId: user.id,
          name: user.fullName || prev.name,
          username: finalUsername,
          email: user.primaryEmailAddress?.emailAddress || prev.email,
        };
      });
      setProfileImage(user.imageUrl);
    }
  }, [isLoaded, user, isOwnProfile]);

  React.useEffect(() => {
    const savedFollowers = localStorage.getItem('codeyx_followers_list');
    const savedFollowing = localStorage.getItem('codeyx_following_list');

    if (savedFollowers) {
      setFollowersList(JSON.parse(savedFollowers));
    }
    if (savedFollowing) {
      setFollowingList(JSON.parse(savedFollowing));
    }
  }, []);

  const toggleProjectDesc = (title: string) => {
    setExpandedProjects(prev => prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title]);
  };

  const handleToggleFollow = (userToToggle: any) => {
    const isCurrentlyFollowing = userToToggle.isFollowing;

    setFollowersList(prev => {
      const next = prev.map(u =>
        u.username === userToToggle.username
          ? { ...u, isFollowing: !isCurrentlyFollowing }
          : u
      );
      localStorage.setItem('codeyx_followers_list', JSON.stringify(next));
      return next;
    });

    if (isCurrentlyFollowing) {
      setFollowingList(prev => {
        const next = prev.filter(u => u.username !== userToToggle.username);
        localStorage.setItem('codeyx_following_list', JSON.stringify(next));
        return next;
      });
    } else {
      setFollowingList(prev => {
        let next;
        if (!prev.some(u => u.username === userToToggle.username)) {
          next = [{ ...userToToggle, isFollowing: true }, ...prev];
        } else {
          next = prev;
        }
        localStorage.setItem('codeyx_following_list', JSON.stringify(next));
        return next;
      });
    }
  };

  // States rearranged to the top of component

  const [skills, setSkills] = useState<{ name: string; level: string; color: string }[]>([]);

  const [achievementsList, setAchievementsList] = useState<any[]>([]);

  const combinedAchievements = React.useMemo(() => {
    const list = [...achievementsList];
    
    // Developer Rank Badge
    if (overallStats.developerRank > 0) {
      const devRank = overallStats.developerRank;
      let devTitle = 'Developer';
      let devDesc = `Rank #${devRank} Global Developer on Codeyx`;
      let devColor = 'text-blue-500';
      let devBg = 'bg-blue-500/10';
      let devIcon = Code2;
      if (devRank === 1) {
        devTitle = 'Lead Architect';
        devDesc = 'Rank #1 Global Developer on Codeyx';
        devColor = 'text-yellow-500';
        devBg = 'bg-yellow-500/10';
        devIcon = Crown;
      } else if (devRank === 2) {
        devTitle = 'Senior Engineer';
        devDesc = 'Rank #2 Global Developer on Codeyx';
        devColor = 'text-purple-500';
        devBg = 'bg-purple-500/10';
        devIcon = Crown;
      } else if (devRank === 3) {
        devTitle = 'Staff Engineer';
        devDesc = 'Rank #3 Global Developer on Codeyx';
        devColor = 'text-[#FF8A00]';
        devBg = 'bg-orange-500/10';
        devIcon = Crown;
      } else if (devRank <= 6) {
        devTitle = 'Pro Developer';
        devDesc = `Rank #${devRank} Global Developer on Codeyx`;
        devColor = 'text-emerald-500';
        devBg = 'bg-emerald-500/10';
        devIcon = Code2;
      }
      list.unshift({ title: devTitle, desc: devDesc, time: 'Active', platform: 'Codeyx', icon: devIcon, bg: devBg, color: devColor });
    }

    // Coder Rank Badge
    if (overallStats.rank > 0) {
      const rank = overallStats.rank;
      let title = 'Competitor';
      let desc = `Rank #${rank} Global Coder on Codeyx`;
      let color = 'text-blue-500';
      let bg = 'bg-blue-500/10';
      let icon = Shield;
      if (rank === 1) {
        title = 'Grandmaster';
        desc = 'Rank #1 Global Coder on Codeyx';
        color = 'text-yellow-500';
        bg = 'bg-yellow-500/10';
        icon = Crown;
      } else if (rank === 2) {
        title = 'Master';
        desc = 'Rank #2 Global Coder on Codeyx';
        color = 'text-purple-500';
        bg = 'bg-purple-500/10';
        icon = Crown;
      } else if (rank === 3) {
        title = 'Candidate Master';
        desc = 'Rank #3 Global Coder on Codeyx';
        color = 'text-[#FF8A00]';
        bg = 'bg-orange-500/10';
        icon = Crown;
      } else if (rank <= 6) {
        title = 'Diamond';
        desc = `Rank #${rank} Global Coder on Codeyx`;
        color = 'text-emerald-500';
        bg = 'bg-emerald-500/10';
        icon = Gem;
      }
      list.unshift({ title, desc, time: 'Active', platform: 'Codeyx', icon, bg, color });
    }
    return list;
  }, [achievementsList, overallStats.rank, overallStats.developerRank]);
  const [topLanguagesList, setTopLanguagesList] = useState<{name: string, count: number, percent: number}[]>([]);
  const [heatmapMap, setHeatmapMap] = useState<Record<string, number>>({});
  const [rawPlatformStats, setRawPlatformStats] = useState<any[]>([]);
  const [themeMode, setThemeMode] = useState<'dark' | 'light'>('dark');

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const isDark = document.documentElement.classList.contains('dark');
    setThemeMode(isDark ? 'dark' : 'light');
    
    const observer = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains('dark');
      setThemeMode(isDark ? 'dark' : 'light');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  const [recentActivityList, setRecentActivityList] = useState<any[]>([]);

  const [courses, setCourses] = useState<{ title: string; author: string; status: string; image: string; link: string }[]>([]);

  const [projects, setProjects] = useState<{ title: string; desc: string; tags: string[]; link: string; github: string; image: string }[]>([]);
  const [deletedProjectIds, setDeletedProjectIds] = useState<string[]>([]);

  const [platformsData, setPlatformsData] = useState([
    {
      name: 'LeetCode',
      iconColor: 'text-yellow-500',
      primaryStatLabel: 'Problems Solved',
      primaryStatValue: '0',
      difficulty: { easy: 0, medium: 0, hard: 0 },
      stats: [
        { label: 'Current Rating', value: '—' },
        { label: 'Top Rating', value: '—', color: 'text-orange-500' },
        { label: 'Global Rank', value: '—' },
        { label: 'Streak', value: '—', color: 'text-orange-500' }
      ],
      chartColor: '#EAB308',
      platformId: 'leetcode'
    },
    {
      name: 'GeeksforGeeks',
      iconColor: 'text-emerald-500',
      primaryStatLabel: 'Problems Solved',
      primaryStatValue: '0',
      difficulty: { easy: 0, medium: 0, hard: 0 },
      stats: [
        { label: 'Coding Score', value: '—' },
        { label: 'Global Rank', value: '—' },
        { label: 'Streak', value: '—', color: 'text-emerald-400' }
      ],
      chartColor: '#2F8D46',
      platformId: 'geeksforgeeks'
    },
    {
      name: 'Codeforces',
      iconColor: 'text-blue-500',
      primaryStatLabel: 'Problems Solved',
      primaryStatValue: '0',
      difficulty: { easy: 0, medium: 0, hard: 0 },
      stats: [
        { label: 'Current Rating', value: '—' },
        { label: 'Top Rating', value: '—', color: 'text-purple-500' },
        { label: 'Current Rank', value: '—' },
        { label: 'Streak', value: '—', color: 'text-blue-400' }
      ],
      chartColor: '#3B82F6',
      platformId: 'codeforces'
    },
    {
      name: 'CodeChef',
      iconColor: 'text-amber-700',
      primaryStatLabel: 'Problems Solved',
      primaryStatValue: '0',
      difficulty: { easy: 0, medium: 0, hard: 0 },
      stats: [
        { label: 'Current Rating', value: '—' },
        { label: 'Stars', value: '—', color: 'text-amber-500' },
        { label: 'Global Rank', value: '—' },
        { label: 'Highest Rating', value: '—' }
      ],
      chartColor: '#F59E0B',
      platformId: 'codechef'
    },
    {
      name: 'GitHub',
      iconColor: 'text-gray-800 dark:text-white',
      primaryStatLabel: 'Contributions',
      primaryStatValue: '0',
      stats: [
        { label: 'Repositories', value: '—' },
        { label: 'Followers', value: '—' }
      ],
      chartColor: '#10B981',
      platformId: 'github'
    }
  ]);

  const [profileLoading, setProfileLoading] = useState(false);

  const loadDynamicData = async () => {
    if (!targetUserId) return;
    setProfileLoading(true);
    try {
      // 1. Fetch details from Leaderboard user profile endpoint
      const [leaderRes, fullLeaderRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005/api'}/leaderboard/user/${targetUserId}`),
        fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005/api'}/leaderboard`)
      ]);
      const leaderData = await leaderRes.json();
      const fullLeaderData = await fullLeaderRes.json();

      // 2. Fetch bio details from MERN profile endpoint
      const profileRes = await profileService.getProfile(targetUserId);
      const pData = profileRes.data || {};

      setProfile(prev => ({
        ...prev,
        clerkId: targetUserId,
        name: pData.name || prev.name || 'Developer',
        username: pData.username || prev.username || '',
        location: pData.location || (isOwnProfile ? 'Add Location' : '—'),
        github: pData.socialLinks?.github || (isOwnProfile ? 'Add GitHub' : '—'),
        bio: pData.bio || (isOwnProfile ? 'Add a short bio or tagline...' : 'This user hasn\'t added a bio yet.'),
        about: pData.about || (isOwnProfile ? 'Tell others about yourself...' : 'No details provided yet.'),
        college: pData.college || (isOwnProfile ? 'Add College' : '—'),
        degree: pData.degree || (isOwnProfile ? 'Add Degree' : '—'),
        branch: pData.branch || (isOwnProfile ? 'Add Branch' : '—'),
        jobRole: pData.jobRole || (isOwnProfile ? 'Add Job Role' : '—'),
        year: pData.year || (isOwnProfile ? 'Add Year' : '—'),
        email: pData.email || (isOwnProfile ? 'Add Email' : '—'),
        portfolio: pData.portfolio || (isOwnProfile ? 'Add Portfolio' : '—'),
        linkedin: pData.socialLinks?.linkedin || (isOwnProfile ? 'Add LinkedIn' : '—'),
        twitter: pData.socialLinks?.twitter || (isOwnProfile ? 'Add Twitter' : '—'),
        instagram: pData.socialLinks?.instagram || (isOwnProfile ? 'Add Instagram' : '—'),
        verificationStatus: pData.verificationStatus || 'UNVERIFIED_STUDENT'
      }));

      if (pData.skills && Array.isArray(pData.skills)) {
        const colors = ['orange', 'blue', 'emerald', 'purple', 'rose', 'cyan'];
        const mappedSkills = pData.skills.map((s: string, i: number) => ({
          name: s,
          level: 'Intermediate',
          color: colors[i % colors.length]
        }));
        setSkills(mappedSkills);
      } else {
        setSkills([]);
      }

      if (pData.courses && Array.isArray(pData.courses)) {
        setCourses(pData.courses);
      } else {
        setCourses([]);
      }

      // 3. Fetch real projects
      let projectsArray: any[] = [];
      try {
        const projectsRes = await profileService.getProjects(targetUserId);
        const rawProjects = projectsRes.data || [];
        if (Array.isArray(rawProjects)) {
          const filteredProjects = isOwnProfile
            ? rawProjects
            : rawProjects.filter((p: any) => p.visibility === 'public');

          projectsArray = filteredProjects.map((p: any) => ({
            _id: p._id,
            title: p.title || '',
            desc: p.description || '',
            tags: p.techStack || [],
            github: p.githubUrl || '',
            link: p.liveUrl || '',
            image: p.screenshotUrl || '',
            visibility: p.visibility || 'private',
            ratings: p.ratings || [],
            deploymentProvider: p.deploymentProvider || 'Source Only'
          }));
          setProjects(projectsArray);
        }
      } catch (projErr) {
        console.error('Failed to fetch projects:', projErr);
      }

      if (leaderData.success && leaderData.data) {
        const uData = leaderData.data;

        setProfile(prev => ({
          ...prev,
          name: (isOwnProfile && user?.fullName) ? user.fullName : (uData.user || prev.name),
          username: uData.username || prev.username,
        }));

        let realRank = 0;
        let developerRank = 0;
        if (fullLeaderData.success && fullLeaderData.data) {
           const userInLeaderboard = fullLeaderData.data.find((u: any) => u.userId === targetUserId);
           if (userInLeaderboard) {
               realRank = userInLeaderboard.rank;
           }

           const sortedForDev = [...fullLeaderData.data].sort((a: any, b: any) => {
             if ((b.developerScore || 0) !== (a.developerScore || 0))
               return (b.developerScore || 0) - (a.developerScore || 0);
             return (b.rating || 0) - (a.rating || 0);
           });
           
           developerRank = sortedForDev.findIndex((u: any) => u.userId === targetUserId) + 1;
        }

        setOverallStats({
          problems: uData.problems || 0,
          contests: uData.contests || 0,
          projects: projectsArray ? projectsArray.length : 0,
          points: Math.round((uData.rating || 0) * 10),
          rank: realRank,
          developerRank: developerRank,
          percentile: uData.winRate ? `Top ${100 - uData.winRate}%` : 'Top 10%'
        });

        if (uData.avatarUrl) {
          setProfileImage(uData.avatarUrl);
        }
      }
    } catch (err) {
      console.error('Error loading dynamic profile data:', err);
    } finally {
      setProfileLoading(false);
    }
  };

  React.useEffect(() => {
    if (targetUserId) {
      loadDynamicData();
    }
  }, [targetUserId, isOwnProfile]);

  React.useEffect(() => {
    if (!targetUserId) return;

    const loadPlatformStats = async () => {
      try {
        const token = isOwnProfile ? await getToken() : undefined;
        const statsRes = isOwnProfile
          ? await platformService.getAllPlatformStats(targetUserId, token)
          : await platformService.getPublicPlatformStats(targetUserId);
        const pArray = Array.isArray(statsRes) ? statsRes : (Array.isArray(statsRes.data) ? statsRes.data : (statsRes.data?.data || []));

        if (pArray && pArray.length > 0) {
          setPlatformsData(prev => prev.map(p => {
            const realData = pArray.find((item: any) => item.platform === p.platformId);
            if (!realData) return { ...p, isConnected: false };

            const total = realData.totalSolved || 0;
            const rating = realData.rating || 0;
            const stats = realData.stats || {};
            const pUsername = realData.username || targetUserId;

            let platformLink = '#';
            if (p.platformId === 'leetcode') platformLink = `https://leetcode.com/u/${pUsername}`;
            else if (p.platformId === 'codeforces') platformLink = `https://codeforces.com/profile/${pUsername}`;
            else if (p.platformId === 'codechef') platformLink = `https://www.codechef.com/users/${pUsername}`;
            else if (p.platformId === 'github') platformLink = `https://github.com/${pUsername}`;
            else if (p.platformId === 'geeksforgeeks') platformLink = `https://auth.geeksforgeeks.org/user/${pUsername}`;
            else if (p.platformId === 'hackerrank') platformLink = `https://www.hackerrank.com/profile/${pUsername}`;
            else if (p.platformId === 'atcoder') platformLink = `https://atcoder.jp/users/${pUsername}`;
            else if (p.platformId === 'hackerearth') platformLink = `https://www.hackerearth.com/@${pUsername}`;

            if (p.platformId === 'leetcode') {
              const easy = stats.easySolved || stats.extra?.easy || stats.metadata?.extra?.easy || stats.easy || 0;
              const medium = stats.mediumSolved || stats.extra?.medium || stats.metadata?.extra?.medium || stats.medium || 0;
              const hard = stats.hardSolved || stats.extra?.hard || stats.metadata?.extra?.hard || stats.hard || 0;
              
              // Extract numeric rank if it comes as a string like "Global Rank: 883869"
              let parsedGlobalRank = 0;
              if (stats.extra?.globalRanking) {
                parsedGlobalRank = parseInt(stats.extra.globalRanking);
              } else if (typeof stats.globalRank === 'string') {
                const match = stats.globalRank.match(/\d+/);
                if (match) parsedGlobalRank = parseInt(match[0]);
              } else if (typeof stats.globalRank === 'number') {
                parsedGlobalRank = stats.globalRank;
              }

              const topPct = stats.extra?.topPercentage || stats.metadata?.extra?.topPercentage || 0;

              return {
                ...p,
                isConnected: true,
                link: platformLink,
                primaryStatValue: total.toLocaleString(),
                difficulty: { easy, medium, hard },
                stats: [
                  { label: 'Current Rating', value: rating > 0 ? rating.toLocaleString() : '—' },
                  { label: 'Top Rating', value: stats.highestRating > 0 ? stats.highestRating.toLocaleString() : '—', color: 'text-orange-500' },
                  { label: 'Global Rank', value: parsedGlobalRank > 0 ? `#${parsedGlobalRank.toLocaleString()}` : '—' },
                  { label: 'Streak', value: stats.extra?.streak > 0 ? `${stats.extra.streak} Days` : 'Active', color: 'text-orange-500' }
                ],
                topPercentage: topPct
              };
            }

            if (p.platformId === 'codeforces') {
              const easy = stats.easySolved || stats.extra?.easy || stats.metadata?.extra?.easy || stats.easy || 0;
              const medium = stats.mediumSolved || stats.extra?.medium || stats.metadata?.extra?.medium || stats.medium || 0;
              const hard = stats.hardSolved || stats.extra?.hard || stats.metadata?.extra?.hard || stats.hard || 0;
              const currentRank = stats.stars || stats.extra?.rank || stats.metadata?.extra?.rank || '—';

              return {
                ...p,
                isConnected: true,
                link: platformLink,
                primaryStatValue: total.toLocaleString(),
                difficulty: { easy, medium, hard },
                stats: [
                  { label: 'Current Rating', value: rating > 0 ? rating.toLocaleString() : '—' },
                  { label: 'Top Rating', value: stats.highestRating > 0 ? stats.highestRating.toLocaleString() : '—', color: 'text-purple-500' },
                  { label: 'Current Rank', value: typeof currentRank === 'string' ? currentRank.charAt(0).toUpperCase() + currentRank.slice(1) : currentRank },
                  { label: 'Streak', value: 'Active', color: 'text-blue-400' }
                ]
              };
            }

            if (p.platformId === 'codechef') {
              const easy = stats.easySolved || stats.partiallySolved || stats.extra?.partiallySolved || stats.metadata?.extra?.partiallySolved || 0;
              const medium = stats.mediumSolved || stats.fullySolved || stats.extra?.fullySolved || stats.metadata?.extra?.fullySolved || 0;
              const hard = stats.hardSolved || stats.extra?.hard || stats.metadata?.extra?.hard || 0;

              return {
                ...p,
                isConnected: true,
                link: platformLink,
                primaryStatValue: total.toLocaleString(),
                difficulty: { easy, medium, hard },
                stats: [
                  { label: 'Current Rating', value: rating > 0 ? rating.toLocaleString() : '—' },
                  { label: 'Stars', value: stats.starsNum ? `${stats.starsNum} ★` : (stats.stars ? `${stats.stars}` : '—'), color: 'text-amber-500' },
                  { label: 'Global Rank', value: stats.globalRank ? `#${stats.globalRank.toLocaleString()}` : '—' },
                  { label: 'Highest Rating', value: stats.highestRating > 0 ? stats.highestRating.toString() : '—' }
                ]
              };
            }

            if (p.platformId === 'geeksforgeeks') {
              const easy = stats.easy || stats.easySolved || 0;
              const medium = stats.medium || stats.mediumSolved || 0;
              const hard = stats.hard || stats.hardSolved || 0;
              const score = stats.codingScore || stats.score || 0;

              return {
                ...p,
                isConnected: true,
                link: platformLink,
                primaryStatValue: total.toLocaleString(),
                difficulty: { easy, medium, hard },
                stats: [
                  { label: 'Coding Score', value: score > 0 ? score.toLocaleString() : '—' },
                  { label: 'Global Rank', value: stats.globalRank ? `#${stats.globalRank.toLocaleString()}` : '—' },
                  { label: 'Streak', value: stats.streak > 0 ? `${stats.streak} Days` : 'Active', color: 'text-emerald-400' }
                ]
              };
            }

            if (p.platformId === 'github') {
              const totalContributions = stats.metadata?.extra?.totalContributions || stats.commitsCount || 0;
              const reposCount = stats.metadata?.repositoriesCount || total || 0;
              const followersCount = stats.followers || 0;
              return {
                ...p,
                isConnected: true,
                link: platformLink,
                primaryStatValue: totalContributions.toLocaleString(),
                stats: [
                  { label: 'Repositories', value: reposCount.toLocaleString() },
                  { label: 'Followers', value: followersCount.toLocaleString() }
                ]
              };
            }

            return { ...p, isConnected: true, link: platformLink };
          }));
          // Aggregate heatmap and recent activity
          const aggHeatmap: Record<string, number> = {};
          const allRecent: any[] = [];
          const allAchievements: any[] = [];
          const langCounts: Record<string, number> = {};
          
          pArray.forEach((pData: any) => {
            const platformId = pData.platform;
            const stats = pData.stats || {};

            // Submissions & Languages
            const subs = stats.submissions || stats.metadata?.submissions || [];
            if (Array.isArray(subs)) {
              subs.forEach((s: any) => {
                allRecent.push({
                  ...s,
                  platform: platformId,
                  // Try to parse standard date objects for sorting
                  timestamp: s.timestamp ? s.timestamp * 1000 : new Date(s.date || s.creationTime || 0).getTime()
                });
                
                // Track language if present and valid
                if (s.language && typeof s.language === 'string') {
                  const lang = s.language.toLowerCase();
                  if (lang !== 'unknown' && lang !== 'n/a' && lang !== '') {
                    langCounts[lang] = (langCounts[lang] || 0) + 1;
                  }
                }
              });
            }
            
            // Languages (if already provided as an array by the platform)
            const langs = stats.languages || stats.metadata?.languages || [];
            if (Array.isArray(langs)) {
               langs.forEach((l: any) => {
                  let langName = '';
                  let langCount = 1;

                  if (typeof l === 'string') {
                     langName = l.toLowerCase();
                  } else if (l.name) {
                     langName = l.name.toLowerCase();
                     langCount = l.count || 1;
                  }

                  if (langName && langName !== 'unknown' && langName !== 'n/a' && langName !== '') {
                     langCounts[langName] = (langCounts[langName] || 0) + langCount;
                  }
               });
            }

            // Achievements / Badges
            const badges = stats.badges || stats.metadata?.badges || [];
            if (Array.isArray(badges)) {
              badges.forEach((b: string) => {
                allAchievements.push({
                   title: b,
                   desc: `Earned on ${platformId}`,
                   time: 'Recent',
                   platform: platformId,
                   icon: Trophy,
                   bg: 'bg-orange-500/10',
                   color: 'text-orange-500'
                });
              });
            }
          });
          
          // Calculate percentages for languages
          const totalLangs = Object.values(langCounts).reduce((a, b) => a + b, 0);
          const topLangs = Object.entries(langCounts)
            .map(([name, count]) => ({
               name: name.charAt(0).toUpperCase() + name.slice(1),
               count,
               percent: totalLangs > 0 ? Math.round((count / totalLangs) * 100) : 0
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 4);

          setRawPlatformStats(pArray);
          setRecentActivityList(allRecent.sort((a, b) => b.timestamp - a.timestamp).slice(0, 15));
          setAchievementsList(allAchievements);
          setTopLanguagesList(topLangs);
        }
      } catch (err) {
        console.error('Error loading dynamic platform stats:', err);
      }
    };

    loadPlatformStats();
  }, [targetUserId]);

  React.useEffect(() => {
    const aggHeatmap: Record<string, number> = {};
    rawPlatformStats.forEach((pData: any) => {
      const platformId = pData.platform;
      if (selectedHeatmapPlatform !== 'all' && platformId !== selectedHeatmapPlatform) return;
      
      const stats = pData.stats || {};
      const hm = stats.heatmap || stats.metadata?.heatmap || stats.metadata?.extra?.heatmap || [];
      if (Array.isArray(hm)) {
        hm.forEach((h: any) => {
          const d = h.date;
          if (d) {
            aggHeatmap[d] = (aggHeatmap[d] || 0) + (h.count || 1);
          }
        });
      }
    });
    setHeatmapMap(aggHeatmap);
  }, [rawPlatformStats, selectedHeatmapPlatform]);

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#050505] text-black dark:text-white font-sans flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-xs font-black uppercase tracking-widest text-[#FF8A00] animate-pulse">Loading Profile...</p>
      </div>
    );
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSaveProjects = async () => {
    try {
      // 1. Delete removed projects
      for (const id of deletedProjectIds) {
        await projectService.deleteProject(id);
      }
      setDeletedProjectIds([]);

      // 2. Save / Update remaining projects
      for (const proj of projects) {
        const payload = {
          title: proj.title,
          description: proj.desc,
          techStack: proj.tags,
          githubUrl: proj.github,
          liveUrl: proj.link,
          screenshotUrl: proj.image,
          visibility: 'public',
        };

        if ((proj as any)._id) {
          await projectService.updateProject((proj as any)._id, payload);
        } else {
          await projectService.createProject(payload);
        }
      }

      setIsManagingProjects(false);
      await loadDynamicData();
    } catch (err) {
      console.error('Failed to save projects:', err);
      alert('Failed to save projects. Please check your connection or authentication.');
    }
  };

  const handleSaveSkills = async () => {
    try {
      const skillsArray = skills.map((s: any) => s.name);
      await profileService.updateProfile({
        userId: user?.id || '',
        skills: skillsArray
      });
      setIsManagingSkills(false);
    } catch (err) {
      console.error('Failed to save skills:', err);
      alert('Failed to save skills. Please try again.');
    }
  };

  const handleSaveCourses = async () => {
    try {
      await profileService.updateProfile({
        userId: user?.id || '',
        courses: courses
      });
      setIsManagingCourses(false);
    } catch (err) {
      console.error('Failed to save courses:', err);
      alert('Failed to save courses. Please try again.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const newUsername = formData.get('username') as string;

    const profilePayload = {
      userId: user?.id || '', // Link Clerk Authentication ID to MongoDB User Document
      name: profile.name,
      username: newUsername,
      location: formData.get('location') as string,
      github: formData.get('github') as string,
      bio: formData.get('bio') as string,
      about: formData.get('about') as string,
      college: formData.get('college') as string,
      degree: formData.get('degree') as string,
      branch: formData.get('branch') as string,
      jobRole: formData.get('jobRole') as string,
      year: formData.get('year') as string,
      email: formData.get('email') as string,
      portfolio: formData.get('portfolio') as string,
      linkedin: formData.get('linkedin') as string,
      twitter: formData.get('twitter') as string,
      instagram: formData.get('instagram') as string,
      socialLinks: {
        github: formData.get('github') as string,
        linkedin: formData.get('linkedin') as string,
        twitter: formData.get('twitter') as string,
        instagram: formData.get('instagram') as string,
      }
    };

    if (usernameError || isCheckingUsername) return;

    try {
      setUsernameError('');
      // Send payload to the MERN backend to update MongoDB
      await profileService.updateProfile(profilePayload);

      if (newUsername !== profile.username) {
        setLastUsernameChange(new Date());
        localStorage.setItem('codeyx_username', newUsername);
        if (user?.id) {
          localStorage.setItem(`codeyx_username_${user.id}`, newUsername);
        }
        window.dispatchEvent(new CustomEvent('profileUpdated', { detail: newUsername }));
      }

      // We also update state optimistically for immediate UI feedback
      setProfile((prev: any) => ({ ...prev, ...profilePayload }));
      setIsEditing(false);
    } catch (error: any) {
      console.error("Failed to update profile", error);
      const msg = error?.message || error?.data?.message || error?.response?.data?.message || (typeof error === 'string' ? error : "Failed to save profile");
      if (msg.toLowerCase().includes('username')) {
        setUsernameError(msg);
      } else {
        alert("Error details: " + JSON.stringify(error));
      }
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] text-black dark:text-white font-sans pb-20 selection:bg-orange-500/30">
      <TopNavbar />

      {!isPublic && (
        <div className="bg-rose-500/10 border-b border-rose-500/20 text-rose-500 text-sm font-semibold py-2 px-4 flex items-center justify-center gap-2">
          <Shield size={14} />
          Your profile is currently private. Only you can see this page.
        </div>
      )}

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-8">

        {/* HEADER SECTION */}
        <div className="relative w-full rounded-3xl border border-gray-200 dark:border-white/5 bg-gray-50 dark:bg-[#0A0A0C] overflow-hidden p-8 mb-6 flex flex-col md:flex-row items-start md:items-center gap-8 shadow-2xl">
          {/* Background Grid Pattern & Glows */}
          <div className="absolute inset-0 pointer-events-none opacity-20"
            style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)', backgroundSize: '24px 24px' }}>
          </div>
          <div className="absolute top-[-50%] right-[-10%] w-[50%] h-[200%] bg-orange-500/10 blur-[120px] rounded-full pointer-events-none transform rotate-12" />

          {/* Large Watermark */}
          <div className="absolute right-10 top-1/2 -translate-y-1/2 opacity-20 pointer-events-none hidden lg:block">
            <span className="text-[180px] font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500 tracking-tighter leading-none" style={{ textShadow: '0 0 80px rgba(255,138,0,0.5)' }}>
              &lt;/&gt;
            </span>
          </div>

          {/* Profile Photo */}
          <div className="relative z-10 shrink-0 group">
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full p-1 bg-gradient-to-br from-orange-500 to-amber-600 relative z-10 shadow-[0_0_40px_rgba(255,138,0,0.3)]">
              <div className="w-full h-full rounded-full bg-white dark:bg-[#050505] p-1">
                <img
                  src={foundUser ? foundUser.image : (profileImage || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80")}
                  alt="Profile"
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>
            {/* Camera Icon Overlay */}
            {isOwnProfile && (
              <button aria-label="Edit profile photo" onClick={() => setIsEditing(true)} className="absolute bottom-2 right-2 w-10 h-10 bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-full flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white hover:border-white/30 transition-all z-20 opacity-0 group-hover:opacity-100 shadow-lg cursor-pointer">
                <Camera size={16} />
              </button>
            )}
          </div>

          {/* Profile Info */}
          <div className="flex-1 relative z-10 flex flex-col gap-3 w-full">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
              <div className="flex items-center gap-3">
                <h1 className="text-3xl md:text-4xl font-bold text-black dark:text-white tracking-tight">{profile.name}</h1>
                <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center text-black dark:text-white">
                  <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current" xmlns="http://www.w3.org/2000/svg"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>
                </div>
                {overallStats.rank > 0 && overallStats.rank <= 100 && (
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${overallStats.rank <= 3 ? 'bg-amber-500/10 border border-amber-500/30 text-amber-500' : 'bg-purple-500/10 border border-purple-500/30 text-purple-400'}`}>
                    <Trophy size={12} className={overallStats.rank <= 3 ? 'fill-amber-500' : 'fill-purple-400'} />
                    Top 100 (Rank #{overallStats.rank})
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3">
                {isOwnProfile && (
                  <button
                    onClick={() => setIsPublic(!isPublic)}
                    className={`group flex items-center justify-center gap-2 h-10 px-6 rounded-xl border ${isPublic ? 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10 hover:border-emerald-500/50 hover:shadow-[0_0_15px_rgba(16,185,129,0.2)]' : 'border-rose-500/30 text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/50 hover:shadow-[0_0_15px_rgba(244,63,94,0.2)]'} text-sm font-bold bg-transparent transition-all duration-300 backdrop-blur-md`}
                  >
                    <Shield size={16} className={`${isPublic ? 'group-hover:text-emerald-400' : 'group-hover:text-rose-400'} transition-colors`} />
                    {isPublic ? 'Public' : 'Private'}
                  </button>
                )}
                <button onClick={handleCopyLink} className="group flex items-center justify-center gap-2 h-10 px-6 rounded-xl border border-gray-300 dark:border-white/20 bg-transparent hover:bg-gray-100 dark:hover:bg-white/5 text-sm font-bold text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-white/40 transition-all duration-300 backdrop-blur-md">
                  {isCopied ? <Check size={16} className="text-green-500" /> : <Copy size={16} className="text-gray-500 group-hover:text-gray-700 dark:group-hover:text-white transition-colors" />}
                  {isCopied ? 'Copied!' : 'Share'}
                </button>
                {isOwnProfile && (
                  <button onClick={() => setIsEditing(true)} className="group flex items-center justify-center gap-2 h-10 px-6 rounded-xl border border-orange-500/40 text-orange-500 hover:bg-orange-500/10 hover:border-orange-500/60 hover:shadow-[0_0_15px_rgba(249,115,22,0.2)] bg-transparent text-sm font-bold transition-all duration-300 backdrop-blur-md">
                    <Edit3 size={16} className="group-hover:text-orange-400 transition-colors" /> Edit Profile
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-600 dark:text-gray-400 font-medium">
              {profile.username && <span className="text-gray-700 dark:text-gray-300">@{profile.username}</span>}
              {profile.location && !profile.location.startsWith('Add ') && (
                <div className="flex items-center gap-1.5"><MapPin size={14} /> {profile.location}</div>
              )}
              {profile.github && !profile.github.startsWith('Add ') && (
                <div className="flex items-center gap-1.5"><Link2 size={14} /> {profile.github}</div>
              )}
            </div>

            {(profile.bio && !profile.bio.startsWith('Add ')) ? (
              <p className="text-gray-600 dark:text-gray-400 text-sm max-w-2xl mt-1 leading-relaxed">
                {profile.bio}
                {isOwnProfile && (
                  <button aria-label="Edit bio" onClick={() => setIsEditing(true)} className="text-orange-500 hover:text-orange-400 ml-2 inline-flex items-center">
                    <Edit3 size={12} />
                  </button>
                )}
              </p>
            ) : isOwnProfile ? (
              <button onClick={() => setIsEditing(true)} className="text-xs text-gray-500 hover:text-orange-500 transition-colors mt-1 flex items-center gap-1.5">
                <Edit3 size={12} /> Add a short bio or tagline...
              </button>
            ) : null}

            <div className="flex items-center gap-3 mt-2">
              {[
                { icon: Mail, url: profile.email ? `mailto:${profile.email}` : '', value: profile.email, label: 'Email' },
                { icon: Github, url: profile.github, value: profile.github, label: 'GitHub' },
                { icon: Linkedin, url: profile.linkedin, value: profile.linkedin, label: 'LinkedIn' },
                { icon: Twitter, url: profile.twitter, value: profile.twitter, label: 'Twitter' },
                { icon: Instagram, url: profile.instagram, value: profile.instagram, label: 'Instagram' },
                { icon: Briefcase, url: profile.portfolio, value: profile.portfolio, label: 'Portfolio' }
              ]
                .filter(s => s.value && s.value.trim() !== '' && !s.value.startsWith('Add ') && s.value !== '—')
                .map((social, i) => (
                  <a key={i} href={social.url?.startsWith('http') || social.url?.startsWith('mailto') ? social.url : `https://${social.url}`} target="_blank" rel="noopener noreferrer" className="group relative w-9 h-9 rounded-full bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white hover:bg-white/10 transition-all">
                    <social.icon size={16} />
                    <span className="absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-lg text-[10px] font-bold text-black dark:text-white opacity-0 group-hover:opacity-100 transition-all pointer-events-none shadow-xl whitespace-nowrap scale-95 group-hover:scale-100 z-50">
                      {social.label}
                    </span>
                  </a>
                ))
              }
              {/* If own profile and no socials filled → show hint */}
              {isOwnProfile && [profile.email, profile.github, profile.linkedin, profile.twitter, profile.instagram, profile.portfolio].filter(v => v && v.trim() !== '' && !v.startsWith('Add ')).length === 0 && (
                <button onClick={() => setIsEditing(true)} className="text-xs text-gray-500 hover:text-orange-500 transition-colors flex items-center gap-1.5 border border-dashed border-gray-300 dark:border-white/10 rounded-full px-3 py-1.5">
                  <Edit3 size={12} /> Add Social Links
                </button>
              )}
            </div>
          </div>
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex items-center gap-8 mb-6 border-b border-gray-200 dark:border-white/5 overflow-x-auto scrollbar-hide">
          {['Overview', 'Platforms', 'Activity'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-sm font-medium whitespace-nowrap border-b-2 transition-colors relative top-[1px] ${activeTab === tab
                ? 'border-orange-500 text-black dark:text-white'
                : 'border-transparent text-gray-500 hover:text-black dark:hover:text-white'
                }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Overview' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* STATS ROW */}
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
              {[
                { icon: Code2, label: 'Problems Solved', value: overallStats.problems.toLocaleString(), color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
                { icon: Trophy, label: 'Contests Participated', value: overallStats.contests.toLocaleString(), color: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
                { icon: FolderGit2, label: 'Projects Built', value: overallStats.projects.toLocaleString(), color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
                { icon: Star, label: 'Total Points', value: overallStats.points.toLocaleString(), color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
                { icon: Shield, label: 'Global Rank', value: `#${overallStats.rank}`, color: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20' },
                { icon: Target, label: 'Percentile', value: overallStats.percentile, color: 'text-pink-500', bg: 'bg-pink-500/10', border: 'border-pink-500/20' },
              ].map((stat, i) => (
                <div key={i} className="bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-2xl p-5 flex items-center gap-4 hover:border-gray-200 dark:border-white/10 transition-colors group">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.bg} ${stat.border} border`}>
                    <stat.icon className={`${stat.color}`} size={20} />
                  </div>
                  <div>
                    <div className="text-xl font-bold text-black dark:text-white group-hover:scale-105 transition-transform origin-left">{stat.value}</div>
                    <div className="text-[11px] text-gray-500 font-medium uppercase tracking-wider mt-1">{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* MAIN GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

              {/* LEFT COL: About Me */}
              <div className="lg:col-span-4 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6 flex flex-col relative">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-black dark:text-white">About Me</h2>
                  {isOwnProfile && (
                    <button onClick={() => setIsEditing(true)} className="w-8 h-8 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center hover:bg-orange-500 hover:text-white transition-colors" title="Edit Profile" aria-label="Edit Profile">
                      <Edit3 size={14} />
                    </button>
                  )}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed mb-6 whitespace-pre-wrap">
                  {profile.about}
                </p>

                <div className="space-y-4 text-sm mt-auto">
                  {[
                    { label: 'Job Role', value: profile.jobRole, component: null },
                    { 
                      label: 'College', 
                      value: profile.college, 
                      component: (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-gray-700 dark:text-gray-300 font-medium">{profile.college}</span>
                          {profile.verificationStatus === 'VERIFIED_STUDENT' && (
                            <span className="text-[9px] font-black uppercase bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 py-0.5 px-2 rounded-full flex items-center gap-1">
                              <Check size={8} className="stroke-[3]" />
                              Verified Student
                            </span>
                          )}
                          {profile.verificationStatus === 'PENDING_INSTITUTION_REVIEW' && (
                            <span className="text-[9px] font-black uppercase bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 py-0.5 px-2 rounded-full">
                              Verification Pending
                            </span>
                          )}

                        </div>
                      ) 
                    },
                    { label: 'Degree', value: profile.degree, component: null },
                    { label: 'Branch', value: profile.branch, component: null },
                    { label: 'Year', value: profile.year, component: null },
                    { label: 'Email', value: profile.email, component: null },
                  ].map((item, i) => (
                    <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                      <span className="text-gray-500 font-medium w-32 flex items-center gap-2 shrink-0 pt-0.5">
                        <Target size={14} className="opacity-50" /> {item.label}
                      </span>
                      {item.component ? item.component : (
                        <span className="text-gray-700 dark:text-gray-300 font-medium">{item.value}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* MIDDLE COL: Skills */}
              <div className="lg:col-span-5 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-black dark:text-white">Skills</h2>
                  {isOwnProfile && (
                    <button onClick={() => setIsManagingSkills(true)} className="text-xs font-bold text-orange-500 hover:text-orange-400">Manage</button>
                  )}
                </div>

                {skills.length === 0 ? (
                  <div className="text-sm text-gray-500 italic py-4">No skills added yet. {isOwnProfile && 'Click Manage to add skills!'}</div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {skills.map((skill, i) => (
                      <div key={i} className="bg-gray-100 dark:bg-[#111115] border border-gray-200 dark:border-white/5 rounded-xl p-3 flex flex-col justify-between hover:border-gray-200 dark:border-white/10 transition-colors group cursor-pointer relative overflow-hidden">
                        <div className={`absolute right-0 bottom-0 w-12 h-12 bg-${skill.color}-500/10 rounded-tl-full blur-xl group-hover:bg-${skill.color}-500/20 transition-colors`}></div>
                        <span className="text-sm font-bold text-black dark:text-white relative z-10">{skill.name}</span>
                        <span className={`text-[10px] font-bold text-${skill.color}-400 uppercase tracking-widest mt-2 relative z-10`}>{skill.level}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* RIGHT COL: Achievements */}
              <div className="lg:col-span-3 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6 flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-black dark:text-white">Recent Achievements</h2>
                  <button onClick={() => setIsViewingAchievements(true)} className="text-xs font-bold text-orange-500 hover:text-orange-400">View All</button>
                </div>

                {combinedAchievements.length === 0 ? (
                  <div className="text-sm text-gray-500 italic py-4">
                    <span className="font-bold text-orange-500 mr-2">Tip:</span>
                    Keep coding on connected platforms to unlock badges here!
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 flex-1">
                    {combinedAchievements.slice(0, 4).map((ach, i) => {
                      const IconComponent = ach.icon || Trophy;
                      return (
                        <div key={i} className="flex items-center gap-4 group cursor-pointer">
                          <div className={`w-12 h-12 rounded-2xl ${ach.bg || 'bg-gray-100 dark:bg-[#111115]'} border border-gray-200 dark:border-white/5 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                            <IconComponent className={ach.color || 'text-yellow-500'} size={20} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold text-black dark:text-white truncate">{ach.title}</h4>
                            <p className="text-xs text-gray-500 truncate mt-0.5">{ach.desc}</p>
                          </div>
                          <div className="text-[10px] text-gray-500 font-medium shrink-0">
                            {ach.time}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            {/* BOTTOM ROW */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
              {/* Courses */}
              <div className="lg:col-span-2 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-black dark:text-white">Courses & Certifications</h2>
                  <div className="flex gap-3">
                    {isOwnProfile && (
                      <button onClick={() => setIsManagingCourses(true)} className="text-xs font-bold text-orange-500 hover:text-orange-400">Manage</button>
                    )}
                    <button onClick={() => setIsViewingCourses(true)} className="text-xs font-bold text-orange-500 hover:text-orange-400">View All</button>
                  </div>
                </div>

                {courses.length === 0 ? (
                  <div className="text-sm text-gray-500 italic py-4">No courses added yet. {isOwnProfile && 'Click Manage to add courses!'}</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {courses.slice(0, 4).map((course, i) => (
                      <div key={i} className="bg-gray-100 dark:bg-[#111115] border border-gray-200 dark:border-white/5 rounded-2xl p-3 flex flex-col group cursor-pointer hover:border-white/20 transition-all">
                        <div className="w-full aspect-[4/3] rounded-xl bg-white dark:bg-[#1A1A1D] mb-3 overflow-hidden relative">
                          {course.image ? (
                            <img src={course.image} alt={course.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
                              <Code2 className="text-black dark:text-white/30" size={32} />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-black dark:text-white truncate">{course.title}</h4>
                          {course.link && (
                            <a href={course.link} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-orange-500 transition-colors shrink-0">
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 truncate mt-1 mb-3">{course.author}</p>
                        <div className="mt-auto">
                          <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-green-500/10 text-green-500 text-[10px] font-bold uppercase tracking-wider border border-green-500/20">
                            {course.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-1 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6 flex flex-col">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-black dark:text-white">Top Languages</h2>
                </div>
                {topLanguagesList.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center py-6">
                    <Code2 size={32} className="text-gray-300 dark:text-white/10" />
                    <p className="text-sm text-gray-500 italic">
                      <span className="font-bold text-orange-500 block mb-1">Tip</span>
                      Connect more platforms or submit code to see language stats!
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col gap-4">
                    {topLanguagesList.map((lang, i) => {
                      const color = getLanguageColor(lang.name);
                      return (
                        <div key={i} className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{ background: color }} />
                              <span className="font-bold text-black dark:text-white">{lang.name}</span>
                            </div>
                            <span className="font-medium" style={{ color }}>{lang.percent}%</span>
                          </div>
                          <div className="h-2 w-full bg-gray-200 dark:bg-white/5 rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full transition-all duration-1000" 
                              style={{ width: `${lang.percent}%`, background: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* PROJECTS ROW */}
            <div className="mt-6 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <FolderGit2 className="text-orange-500" size={20} /> Top Projects
                </h2>
                <div className="flex gap-3">
                  {isOwnProfile && (
                    <button onClick={() => setIsManagingProjects(true)} className="text-xs font-bold text-orange-500 hover:text-orange-400">Manage</button>
                  )}
                  <button onClick={() => setIsViewingProjects(true)} className="text-xs font-bold text-orange-500 hover:text-orange-400">View All</button>
                </div>
              </div>
              {projects.length === 0 ? (
                <div className="text-sm text-gray-500 italic py-4">
                  No projects added yet. {isOwnProfile && 'Click Manage to add your projects!'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {projects.slice(0, 3).map((proj: any, i: number) => (
                    <div
                      key={i}
                      onClick={() => setSelectedProject(proj)}
                      className="bg-white dark:bg-[#111115] border border-gray-200 dark:border-white/5 p-5 rounded-2xl flex flex-col group hover:border-gray-300 dark:hover:border-white/20 transition-all cursor-pointer relative overflow-hidden"
                    >
                      {proj.image && (
                        <div className="w-full h-32 rounded-xl bg-gray-100 dark:bg-[#1A1A1D] mb-4 overflow-hidden shrink-0">
                          <img src={proj.image} alt={proj.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="flex items-center justify-between mb-3">
                        <div className="truncate pr-2">
                          <h3 className="font-bold text-black dark:text-white text-base truncate">{proj.title}</h3>
                          {proj.ratings && proj.ratings.length > 0 && (
                            <div className="flex items-center gap-1 mt-0.5">
                              <Star className="w-3 h-3 text-yellow-400 fill-current" />
                              <span className="text-[10px] font-bold text-gray-500">
                                {getAverageRating(proj.ratings)} ({proj.ratings.length})
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {proj.github && (
                            <a href={proj.github} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
                              <Github size={16} />
                            </a>
                          )}
                          {proj.link && (
                            <a href={proj.link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-gray-400 hover:text-orange-500 transition-colors">
                              <ExternalLink size={16} />
                            </a>
                          )}
                        </div>
                      </div>
                      <p className={`text-sm text-gray-500 mb-4 ${expandedProjects.includes(proj.title) ? '' : 'line-clamp-2'}`}>
                        {proj.desc}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-auto">
                        {(proj.tags || []).map((tag: string, tIdx: number) => (
                          <span key={tIdx} className="px-2 py-1 bg-gray-100 dark:bg-[#1A1A1D] text-gray-600 dark:text-gray-400 text-[10px] font-bold rounded-lg border border-gray-200 dark:border-white/5">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Platforms' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-black dark:text-white">Platforms Overview</h2>
            </div>

            {platformsData.filter((p: any) => p.isConnected).length === 0 ? (
              <div className="text-center py-12 bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl">
                <Code2 size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <h3 className="text-lg font-bold text-black dark:text-white mb-2">No Platforms Connected</h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">
                  {isOwnProfile 
                    ? "You haven't connected any competitive programming platforms yet. Go to your Dashboard settings to link your accounts."
                    : "This user hasn't connected any competitive programming platforms yet."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {platformsData.filter((p: any) => p.isConnected).map((platform, idx) => (
                  <div key={idx} className="bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6 flex flex-col hover:border-gray-300 dark:hover:border-white/10 transition-all group">
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/5 flex items-center justify-center shrink-0">
                          {platform.name === 'GitHub' ? <Github size={20} className="text-black dark:text-white" /> : <Code2 size={20} className={platform.iconColor} />}
                        </div>
                        <h3 className="font-bold text-black dark:text-white text-lg">{platform.name}</h3>
                      </div>
                      <a href={(platform as any).link || '#'} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-full border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-500 hover:text-black dark:hover:text-white hover:bg-gray-50 dark:hover:bg-white/5 transition-all" title={`Visit ${platform.name}`}>
                        <ExternalLink size={14} />
                      </a>
                    </div>

                    <div className="mb-4">
                      <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-1">{platform.primaryStatLabel}</p>
                      <p className="text-3xl font-black text-black dark:text-white">{platform.primaryStatValue}</p>
                    </div>

                    {/* Difficulty Breakdown */}
                    {platform.difficulty && (
                      <div className="flex items-center gap-6 mb-5">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Easy</span>
                          <span className="text-sm font-black text-emerald-500">{platform.difficulty.easy}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Med</span>
                          <span className="text-sm font-black text-yellow-500">{platform.difficulty.medium}</span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Hard</span>
                          <span className="text-sm font-black text-rose-500">{platform.difficulty.hard}</span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-y-4 gap-x-2 mb-6">
                      {platform.stats.map((stat, sIdx) => (
                        <div key={sIdx}>
                          <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider mb-0.5">{stat.label}</p>
                          <p className={`text-sm font-bold ${(stat as any).color || 'text-black dark:text-white'}`}>{stat.value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Faux Sparkline Chart */}
                    <div className="mt-auto pt-4 border-t border-gray-200 dark:border-white/5">
                      <svg className="w-full h-12 overflow-visible" viewBox="0 0 100 30" preserveAspectRatio="none">
                        <path
                          d={`M0,25 C10,20 20,28 30,15 C40,5 50,18 60,10 C70,2 80,12 100,5`}
                          fill="none"
                          stroke={platform.chartColor}
                          strokeWidth="2"
                          vectorEffect="non-scaling-stroke"
                          className="opacity-50 group-hover:opacity-100 transition-opacity"
                        />
                        <path
                          d={`M0,25 C10,20 20,28 30,15 C40,5 50,18 60,10 C70,2 80,12 100,5 L100,30 L0,30 Z`}
                          fill={`url(#gradient-${idx})`}
                          className="opacity-20 group-hover:opacity-40 transition-opacity"
                        />
                        <defs>
                          <linearGradient id={`gradient-${idx}`} x1="0" x2="0" y1="0" y2="1">
                            <stop offset="0%" stopColor={platform.chartColor} stopOpacity="1" />
                            <stop offset="100%" stopColor={platform.chartColor} stopOpacity="0" />
                          </linearGradient>
                        </defs>
                      </svg>
                      <div className="flex justify-between mt-2">
                        <span className="text-[9px] text-gray-500 uppercase tracking-wider">Top {platform.stats[0]?.value?.replace(/[^0-9.%]/g, '') || '5%'} of users</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'Activity' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Heatmap Section */}
            <div className="mb-6">
              <ActivityHeatmap 
                activityData={Object.entries(heatmapMap).map(([date, count]) => ({ date, count }))}
                theme={themeMode}
                availablePlatforms={rawPlatformStats.map(p => ({ 
                  id: p.platform, 
                  name: p.platform.charAt(0).toUpperCase() + p.platform.slice(1) 
                }))}
                selectedPlatformId={selectedHeatmapPlatform}
                onPlatformChange={setSelectedHeatmapPlatform}
              />
            </div>

            {/* Recent Activity List */}
            <div className="bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-3xl p-6">
              <h2 className="text-lg font-bold text-black dark:text-white mb-6">Recent Activity</h2>
              {recentActivityList.length === 0 ? (
                <div className="text-sm text-gray-500 italic py-4 text-center">
                  No recent activity to show. Start solving problems on connected platforms!
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {recentActivityList.map((act, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 bg-white dark:bg-white/5 border border-gray-100 dark:border-white/5 rounded-xl transition-colors hover:border-gray-200 dark:hover:border-white/10">
                      <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-[#111115] flex items-center justify-center text-sm font-black capitalize text-gray-700 dark:text-white shrink-0 shadow-sm border border-gray-200 dark:border-white/5">
                        {act.platform?.slice(0, 1) || 'C'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-black dark:text-white truncate">{act.title || act.name || 'Solved Problem'}</p>
                        <p className="text-[11px] text-gray-500 font-medium capitalize mt-0.5">{act.platform} • {new Date(act.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                      </div>
                      <div className="text-[10px] font-bold text-green-600 dark:text-green-400 bg-green-500/10 dark:bg-green-500/20 px-2.5 py-1 rounded-md shrink-0 uppercase tracking-wide border border-green-500/20">
                        {act.status || 'Solved'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Followers' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <h2 className="text-lg font-bold text-black dark:text-white">Followers ({followersList.length})</h2>
              <div className="relative w-full md:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search followers..."
                  value={followersSearch}
                  onChange={(e) => setFollowersSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl text-sm text-black dark:text-white focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {followersList
                .filter(u => u.name.toLowerCase().includes(followersSearch.toLowerCase()) || u.username.toLowerCase().includes(followersSearch.toLowerCase()))
                .slice(0, visibleFollowers)
                .map((user, idx) => (
                  <div key={idx} className="bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-2xl p-4 flex items-center justify-between group hover:border-gray-300 dark:hover:border-white/10 transition-colors">
                    <Link href={`/profile/${user.username}`} className="flex items-center gap-4 cursor-pointer">
                      <img src={user.image} alt={user.name} className="w-12 h-12 rounded-full object-cover" />
                      <div>
                        <h4 className="text-sm font-bold text-black dark:text-white group-hover:text-orange-500 transition-colors">{user.name}</h4>
                        <p className="text-xs text-gray-500">@{user.username}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{user.role}</p>
                      </div>
                    </Link>
                    <button
                      onClick={() => handleToggleFollow(user)}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${user.isFollowing ? 'bg-gray-200 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20 border border-transparent' : 'bg-orange-500 text-black hover:bg-orange-400 border border-transparent'}`}
                    >
                      {user.isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                ))}
            </div>

            {visibleFollowers < followersList.length && !followersSearch ? (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setVisibleFollowers(prev => Math.min(prev + 12, followersList.length))}
                  className="px-6 py-2 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 text-sm font-bold hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
                >
                  Load More Followers
                </button>
              </div>
            ) : visibleFollowers >= followersList.length && !followersSearch ? (
              <div className="mt-8 text-center">
                <p className="text-sm text-gray-500 font-medium bg-gray-100 dark:bg-white/5 inline-block px-6 py-2 rounded-xl border border-gray-200 dark:border-white/10">
                  Showing all followers. Use the search bar to find a specific user.
                </p>
              </div>
            ) : null}
          </div>
        )}

        {activeTab === 'Following' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <h2 className="text-lg font-bold text-black dark:text-white">Following ({followingList.length})</h2>
              <div className="relative w-full md:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search following..."
                  value={followingSearch}
                  onChange={(e) => setFollowingSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl text-sm text-black dark:text-white focus:outline-none focus:border-orange-500 transition-colors"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {followingList
                .filter(u => u.name.toLowerCase().includes(followingSearch.toLowerCase()) || u.username.toLowerCase().includes(followingSearch.toLowerCase()))
                .slice(0, visibleFollowing)
                .map((user, idx) => (
                  <div key={idx} className="bg-gray-50 dark:bg-[#0A0A0C] border border-gray-200 dark:border-white/5 rounded-2xl p-4 flex items-center justify-between group hover:border-gray-300 dark:hover:border-white/10 transition-colors">
                    <Link href={`/profile/${user.username}`} className="flex items-center gap-4 cursor-pointer">
                      <img src={user.image} alt={user.name} className="w-12 h-12 rounded-full object-cover" />
                      <div>
                        <h4 className="text-sm font-bold text-black dark:text-white group-hover:text-orange-500 transition-colors">{user.name}</h4>
                        <p className="text-xs text-gray-500">@{user.username}</p>
                        <p className="text-[10px] text-gray-400 mt-0.5">{user.role}</p>
                      </div>
                    </Link>
                    <button
                      onClick={() => handleToggleFollow(user)}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${user.isFollowing ? 'bg-gray-200 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-red-500/10 hover:text-red-500 hover:border-red-500/20 border border-transparent' : 'bg-orange-500 text-black hover:bg-orange-400 border border-transparent'}`}
                    >
                      {user.isFollowing ? 'Following' : 'Follow'}
                    </button>
                  </div>
                ))}
            </div>

            {visibleFollowing < followingList.length && !followingSearch ? (
              <div className="mt-8 text-center">
                <button
                  onClick={() => setVisibleFollowing(prev => Math.min(prev + 12, followingList.length))}
                  className="px-6 py-2 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 text-sm font-bold hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
                >
                  Load More Following
                </button>
              </div>
            ) : visibleFollowing >= followingList.length && !followingSearch ? (
              <div className="mt-8 text-center">
                <p className="text-sm text-gray-500 font-medium bg-gray-100 dark:bg-white/5 inline-block px-6 py-2 rounded-xl border border-gray-200 dark:border-white/10">
                  Showing all following. Use the search bar to find a specific user.
                </p>
              </div>
            ) : null}
          </div>
        )}

      </main>

      {/* EDIT PROFILE MODAL */}
      <AnimatePresence>
        {isEditing && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsEditing(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <Edit3 size={18} className="text-orange-500" /> Edit Profile
                </h3>
                <button aria-label="Close" onClick={() => setIsEditing(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
                <form id="edit-profile-form" onSubmit={handleSave} className="flex flex-col gap-5">

                  {/* Photo Edit */}
                  <div className="flex items-center gap-5 mb-2">
                    <button type="button" onClick={() => { setIsEditing(false); openUserProfile(); }} className="w-20 h-20 rounded-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 flex items-center justify-center overflow-hidden relative group cursor-pointer focus:outline-none">
                      <img src={profileImage || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=300&q=80"} alt="Avatar" className="w-full h-full object-cover opacity-60 group-hover:opacity-40 transition-opacity" />
                      <Camera size={24} className="absolute text-black dark:text-white shadow-xl drop-shadow-xl" />
                    </button>
                    <div>
                      <div className="flex items-center gap-3">
                        <h4 className="text-sm font-bold text-black dark:text-white">Profile Photo</h4>
                        <button type="button" onClick={() => { setIsEditing(false); openUserProfile(); }} className="text-[10px] font-bold text-orange-500 hover:text-orange-400 transition-colors">Change in Clerk</button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">Managed securely via Clerk</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="edit-display-name" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Display Name</label>
                        <button type="button" onClick={() => { setIsEditing(false); openUserProfile(); }} className="text-[10px] font-bold text-orange-500 hover:text-orange-400 transition-colors">Change in Clerk</button>
                      </div>
                      <input id="edit-display-name" name="name" defaultValue={profile.name} readOnly placeholder="Your display name" className="w-full bg-gray-100 dark:bg-[#111115] border border-gray-200 dark:border-white/5 rounded-xl px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed focus:outline-none transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <label htmlFor="edit-username" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Username</label>
                        {lastUsernameChange && (
                          <span className="text-[10px] font-medium text-orange-500">
                            Changes locked for {90 - Math.floor((new Date().getTime() - lastUsernameChange.getTime()) / (1000 * 3600 * 24))} days
                          </span>
                        )}
                      </div>
                      <input
                        id="edit-username"
                        name="username"
                        defaultValue={profile.username}
                        placeholder="Your username"
                        required
                        readOnly={!!lastUsernameChange && Math.floor((new Date().getTime() - lastUsernameChange.getTime()) / (1000 * 3600 * 24)) < 90}
                        onChange={(e) => {
                          const val = e.target.value;
                          setUsernameError('');
                          setUsernameSuggestions([]);
                          if (val === profile.username) {
                            setIsCheckingUsername(false);
                            return;
                          }
                          const validFormat = /^[a-zA-Z0-9_]+$/.test(val);
                          if (!validFormat && val.length > 0) {
                            setUsernameError('Letters, numbers, and underscores only.');
                            return;
                          }
                          if (val.length < 4) {
                            if (val.length > 0) setUsernameError('Must be at least 4 characters.');
                            return;
                          }

                          setIsCheckingUsername(true);
                          clearTimeout((window as any).unameTimer);
                          (window as any).unameTimer = setTimeout(async () => {
                            try {
                              const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005/api'}/profile/check-username?username=${encodeURIComponent(val)}`);
                              const data = await res.json();
                              if (!data.available) {
                                setUsernameError(data.error || 'Username is already taken');
                                setUsernameSuggestions(data.suggestions || []);
                              } else {
                                setUsernameSuggestions([]);
                              }
                            } catch (e) { }
                            setIsCheckingUsername(false);
                          }, 600);
                        }}
                        className={`w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors ${!!lastUsernameChange && Math.floor((new Date().getTime() - lastUsernameChange.getTime()) / (1000 * 3600 * 24)) < 90
                            ? 'bg-gray-100 dark:bg-[#111115] border-gray-200 dark:border-white/5 text-gray-500 cursor-not-allowed'
                            : usernameError
                              ? 'bg-white dark:bg-[#1A1A1D] border-red-500/50 text-red-500 focus:border-red-500'
                              : isCheckingUsername
                                ? 'bg-white dark:bg-[#1A1A1D] border-orange-500/50 text-black dark:text-white focus:border-orange-500'
                                : 'bg-white dark:bg-[#1A1A1D] border-gray-200 dark:border-white/10 text-black dark:text-white focus:border-orange-500/50'
                          }`}
                      />
                      {isCheckingUsername && (
                        <p className="text-xs font-semibold text-orange-500 mt-0.5 flex items-center gap-1"><Loader2 size={12} className="animate-spin" /> Checking availability...</p>
                      )}
                      {usernameError && !isCheckingUsername && (
                        <div className="mt-1 space-y-1.5">
                          <p className="text-xs font-semibold text-red-500">{usernameError}</p>
                          {usernameSuggestions.length > 0 && (
                            <div className="bg-white/5 dark:bg-[#0b0f19]/50 border border-gray-200 dark:border-white/5 p-2 rounded-xl">
                              <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider mb-1 ml-1">Suggestions:</p>
                              <div className="flex flex-wrap gap-1.5">
                                {usernameSuggestions.map((suggestion) => (
                                  <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => {
                                      const input = document.getElementById('edit-username') as HTMLInputElement;
                                      if (input) {
                                        input.value = suggestion;
                                        // Manually trigger onChange logic since setting value doesn't fire event
                                        setUsernameError('');
                                        setUsernameSuggestions([]);
                                        setIsCheckingUsername(true);
                                        clearTimeout((window as any).unameTimer);
                                        (window as any).unameTimer = setTimeout(async () => {
                                          try {
                                            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005/api'}/profile/check-username?username=${encodeURIComponent(suggestion)}`);
                                            const data = await res.json();
                                            if (!data.available) {
                                              setUsernameError(data.error || 'Username is already taken');
                                              setUsernameSuggestions(data.suggestions || []);
                                            }
                                          } catch (e) { }
                                          setIsCheckingUsername(false);
                                        }, 600);
                                      }
                                    }}
                                    className="text-xs bg-orange-500/10 border border-orange-500/20 text-orange-500 hover:bg-orange-500/20 hover:border-orange-500/40 rounded-lg px-2.5 py-1 transition-all font-mono"
                                  >
                                    {suggestion}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      {!usernameError && !isCheckingUsername && typeof document !== 'undefined' && (document.getElementById('edit-username') as HTMLInputElement)?.value && (document.getElementById('edit-username') as HTMLInputElement)?.value !== profile.username && (
                        <p className="text-xs font-semibold text-green-500 mt-0.5 flex items-center gap-1">
                          <CheckCircle2 size={12} /> Username available
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-location" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Location</label>
                      <input id="edit-location" name="location" defaultValue={profile.location} placeholder="e.g. New Delhi, India" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="edit-bio" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Bio / Tagline</label>
                    <textarea id="edit-bio" name="bio" defaultValue={profile.bio} placeholder="Write a short bio or tagline..." rows={2} className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors resize-none"></textarea>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="edit-about" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">About Me</label>
                    <textarea id="edit-about" name="about" defaultValue={profile.about} placeholder="Tell others about yourself..." rows={4} className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors resize-none"></textarea>
                  </div>

                  <h4 className="text-sm font-bold text-black dark:text-white mt-2 border-b border-gray-200 dark:border-white/5 pb-2">Academic & Contact</h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5 relative">
                      <label htmlFor="edit-college" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">College</label>
                      <input 
                        id="edit-college" 
                        name="college" 
                        value={collegeInput}
                        onChange={(e) => {
                          setCollegeInput(e.target.value);
                          setShowCollegeDropdown(true);
                        }}
                        onFocus={() => setShowCollegeDropdown(true)}
                        onBlur={() => setTimeout(() => setShowCollegeDropdown(false), 200)}
                        placeholder="Your college or university" 
                        className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" 
                      />
                      {showCollegeDropdown && collegeInput.trim() !== '' && (
                        <div className="absolute z-[100] w-full left-0 top-[100%] mt-1 bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl shadow-2xl max-h-48 overflow-y-auto scrollbar-thin">
                          {loadingColleges ? (
                            <div className="p-3 text-xs text-gray-400 text-center animate-pulse">Searching...</div>
                          ) : colleges.length > 0 ? (
                            colleges.map((college) => (
                              <button
                                key={college._id || college.id}
                                type="button"
                                onMouseDown={() => {
                                  setCollegeInput(college.name);
                                  setShowCollegeDropdown(false);
                                }}
                                className="w-full text-left px-4 py-3 text-xs text-black dark:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-all truncate border-b border-gray-200 dark:border-white/5 last:border-0 flex items-center justify-between"
                              >
                                <span>{college.name}</span>
                                {college.verified && (
                                  <span title="Verified">
                                    <Check size={12} className="text-blue-500" />
                                  </span>
                                )}
                              </button>
                            ))
                          ) : (
                            <div className="p-3 text-center">
                              <p className="text-xs text-gray-400 mb-2">No matching college found.</p>
                              <button
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setIsAddingNewUni(true);
                                  setShowCollegeDropdown(false);
                                }}
                                className="text-xs font-bold text-orange-500 hover:underline"
                              >
                                Request to add it
                              </button>
                            </div>
                          )}
                          {colleges.length > 0 && !loadingColleges && (
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setIsAddingNewUni(true);
                                setShowCollegeDropdown(false);
                              }}
                              className="w-full p-3 text-xs font-bold text-orange-500 hover:bg-gray-100 dark:hover:bg-white/5 border-t border-gray-200 dark:border-white/5 transition-colors flex justify-center items-center gap-1"
                            >
                              Can't find yours? Add it
                            </button>
                          )}
                        </div>
                      )}
                      <p className="text-[10px] text-gray-500">Must exactly match a verified college in our database, or request to add it.</p>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-degree" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Degree</label>
                      <input id="edit-degree" name="degree" defaultValue={profile.degree && profile.degree !== 'Add Degree' && profile.degree !== '—' ? profile.degree : ''} placeholder="e.g. B.Tech" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-branch" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Branch</label>
                      <input id="edit-branch" name="branch" defaultValue={profile.branch && profile.branch !== 'Add Branch' && profile.branch !== '—' ? profile.branch : ''} placeholder="e.g. Computer Science" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-year" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Graduation Year</label>
                      <input id="edit-year" name="year" defaultValue={profile.year && profile.year !== 'Add Year' && profile.year !== '—' ? profile.year : ''} placeholder="e.g. 2021 - 2025" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5 md:col-span-2">
                      <label htmlFor="edit-jobRole" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Job Role</label>
                      <input id="edit-jobRole" name="jobRole" defaultValue={profile.jobRole && profile.jobRole !== 'Add Job Role' && profile.jobRole !== '—' ? profile.jobRole : ''} placeholder="e.g. Software Engineer" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                  </div>

                  <h4 className="text-sm font-bold text-black dark:text-white mt-2 border-b border-gray-200 dark:border-white/5 pb-2">Social Links & Contact</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-email" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Email Address</label>
                      <input id="edit-email" name="email" defaultValue={profile.email && profile.email !== 'Add Email' && profile.email !== '—' ? profile.email : ''} type="email" placeholder="you@example.com" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-portfolio" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Portfolio Website</label>
                      <input id="edit-portfolio" name="portfolio" defaultValue={profile.portfolio && profile.portfolio !== 'Add Portfolio' && profile.portfolio !== '—' ? profile.portfolio : ''} placeholder="yourportfolio.dev" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-github" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">GitHub</label>
                      <input id="edit-github" name="github" defaultValue={profile.github && profile.github !== 'Add GitHub' && profile.github !== '—' ? profile.github : ''} placeholder="github.com/username" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-linkedin" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">LinkedIn</label>
                      <input id="edit-linkedin" name="linkedin" defaultValue={profile.linkedin && profile.linkedin !== 'Add LinkedIn' && profile.linkedin !== '—' ? profile.linkedin : ''} placeholder="linkedin.com/in/username" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-twitter" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Twitter</label>
                      <input id="edit-twitter" name="twitter" defaultValue={profile.twitter && profile.twitter !== 'Add Twitter' && profile.twitter !== '—' ? profile.twitter : ''} placeholder="twitter.com/username" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="edit-instagram" className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">Instagram</label>
                      <input id="edit-instagram" name="instagram" defaultValue={profile.instagram && profile.instagram !== 'Add Instagram' && profile.instagram !== '—' ? profile.instagram : ''} placeholder="instagram.com/username" className="w-full bg-white dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-black dark:text-white focus:outline-none focus:border-orange-500/50 transition-colors" />
                    </div>
                  </div>
                </form>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={() => setIsEditing(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  Cancel
                </button>
                <button type="submit" form="edit-profile-form" disabled={!!usernameError || isCheckingUsername} className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-black dark:text-white text-sm font-bold shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all ${usernameError || isCheckingUsername ? 'bg-orange-500/50 cursor-not-allowed opacity-50' : 'bg-orange-500 hover:bg-orange-400'}`}>
                  {isCheckingUsername ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANAGE SKILLS MODAL */}
      <AnimatePresence>
        {isManagingSkills && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsManagingSkills(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <Code2 size={18} className="text-orange-500" /> Manage Skills
                </h3>
                <button aria-label="Close" onClick={() => setIsManagingSkills(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin flex flex-col gap-3">
                {skills.map((skill, idx) => (
                  <div key={idx} className="flex items-center gap-3 bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/5 p-3 rounded-xl">
                    <input
                      value={skill.name}
                      placeholder="Skill name"
                      aria-label="Skill name"
                      onChange={(e) => {
                        const newSkills = [...skills];
                        newSkills[idx].name = e.target.value;
                        setSkills(newSkills);
                      }}
                      className="flex-1 bg-transparent border-none text-sm font-bold text-black dark:text-white focus:outline-none"
                    />
                    <select
                      aria-label="Skill level"
                      value={skill.level}
                      onChange={(e) => {
                        const newSkills = [...skills];
                        newSkills[idx].level = e.target.value;
                        setSkills(newSkills);
                      }}
                      className="bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-2 py-1 text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                    >
                      <option value="Beginner" className="bg-white dark:bg-[#151518] text-black dark:text-white">Beginner</option>
                      <option value="Intermediate" className="bg-white dark:bg-[#151518] text-black dark:text-white">Intermediate</option>
                      <option value="Advanced" className="bg-white dark:bg-[#151518] text-black dark:text-white">Advanced</option>
                    </select>
                    <button
                      aria-label="Remove skill"
                      onClick={() => setSkills(skills.filter((_, i) => i !== idx))}
                      className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}

                <button
                  onClick={() => setSkills([...skills, { name: 'New Skill', level: 'Beginner', color: 'blue' }])}
                  className="w-full py-3 mt-2 rounded-xl border border-dashed border-gray-300 dark:border-white/20 text-gray-500 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-white/40 hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sm font-semibold flex items-center justify-center gap-2"
                >
                  + Add New Skill
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={handleSaveSkills} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black dark:text-white text-sm font-bold shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all">
                  <Check size={16} /> Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ALL ACHIEVEMENTS MODAL */}
      <AnimatePresence>
        {isViewingAchievements && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsViewingAchievements(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <Trophy size={18} className="text-orange-500" /> All Achievements
                </h3>
                <button aria-label="Close" onClick={() => setIsViewingAchievements(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin flex flex-col gap-4">
                {combinedAchievements.map((ach, idx) => (
                  <div key={idx} className="flex items-center gap-4 bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/5 p-4 rounded-xl hover:border-gray-300 dark:hover:border-white/10 transition-colors">
                    <div className={`w-12 h-12 rounded-2xl ${ach.bg || 'bg-gray-100 dark:bg-[#111115]'} border border-gray-200 dark:border-white/5 flex items-center justify-center shrink-0`}>
                      {ach.icon ? (
                        <ach.icon className={ach.color || 'text-yellow-500'} size={20} />
                      ) : (
                        <Trophy className={ach.color || 'text-yellow-500'} size={20} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-bold text-black dark:text-white truncate">{ach.title}</h4>
                      <p className="text-xs text-gray-500 truncate mt-0.5">{ach.desc}</p>
                    </div>
                    <div className="text-[10px] text-gray-500 font-medium shrink-0">
                      {ach.time}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={() => setIsViewingAchievements(false)} className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-800 dark:text-gray-200 text-sm font-bold border border-gray-200 dark:border-white/10 transition-all">
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ALL COURSES MODAL */}
      <AnimatePresence>
        {isViewingCourses && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsViewingCourses(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <Code2 size={18} className="text-orange-500" /> All Courses & Certifications
                </h3>
                <button aria-label="Close" onClick={() => setIsViewingCourses(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {courses.map((course, idx) => (
                  <div key={idx} className="bg-gray-100 dark:bg-[#111115] border border-gray-200 dark:border-white/5 rounded-2xl p-3 flex flex-col group cursor-pointer hover:border-white/20 transition-all">
                    <div className="w-full aspect-[4/3] rounded-xl bg-white dark:bg-[#1A1A1D] mb-3 overflow-hidden relative">
                      {course.image ? (
                        <img src={course.image} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
                          <Code2 className="text-black dark:text-white/30" size={32} />
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-black dark:text-white truncate">{course.title}</h4>
                      {course.link && (
                        <a href={course.link} target="_blank" rel="noopener noreferrer" className="text-gray-400 hover:text-orange-500 transition-colors shrink-0">
                          <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate mt-1 mb-3">{course.author}</p>
                    <div className="mt-auto">
                      <span className={`inline-flex items-center justify-center px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border ${course.status === 'Completed' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'}`}>
                        {course.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={() => setIsViewingCourses(false)} className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-800 dark:text-gray-200 text-sm font-bold border border-gray-200 dark:border-white/10 transition-all">
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANAGE COURSES MODAL */}
      <AnimatePresence>
        {isManagingCourses && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsManagingCourses(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <Code2 size={18} className="text-orange-500" /> Manage Courses
                </h3>
                <button aria-label="Close" onClick={() => setIsManagingCourses(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin flex flex-col gap-3">
                {courses.map((course, idx) => (
                  <div key={idx} className="flex flex-col gap-2 bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/5 p-3 rounded-xl">
                    <div className="flex items-center gap-3">
                      <input
                        value={course.title}
                        placeholder="Course Title"
                        onChange={(e) => {
                          const newCourses = [...courses];
                          newCourses[idx].title = e.target.value;
                          setCourses(newCourses);
                        }}
                        className="flex-1 bg-transparent border-none text-sm font-bold text-black dark:text-white focus:outline-none"
                      />
                      <button
                        aria-label="Remove course"
                        onClick={() => setCourses(courses.filter((_, i) => i !== idx))}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        value={course.author}
                        placeholder="Instructor/Author"
                        onChange={(e) => {
                          const newCourses = [...courses];
                          newCourses[idx].author = e.target.value;
                          setCourses(newCourses);
                        }}
                        className="flex-1 bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                      />
                      <select
                        title="Course Status"
                        aria-label="Course Status"
                        value={course.status}
                        onChange={(e) => {
                          const newCourses = [...courses];
                          newCourses[idx].status = e.target.value;
                          setCourses(newCourses);
                        }}
                        className="bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                      >
                        <option value="Completed" className="bg-white dark:bg-[#151518] text-black dark:text-white">Completed</option>
                        <option value="In Progress" className="bg-white dark:bg-[#151518] text-black dark:text-white">In Progress</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 relative flex items-center">
                        <input
                          type="file"
                          accept="image/*"
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                          title="Upload Course Thumbnail"
                          aria-label="Upload Course Thumbnail"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              const file = e.target.files[0];
                              if (file.size > 2 * 1024 * 1024) {
                                alert("Image size should be less than 2MB");
                                return;
                              }
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                const newCourses = [...courses];
                                newCourses[idx].image = event.target?.result as string;
                                setCourses(newCourses);
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                        <div className="w-full bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-xs text-gray-600 dark:text-gray-400 flex items-center justify-between pointer-events-none">
                          <span className="truncate">{course.image ? 'Image Selected' : 'Upload Image (Max 2MB)'}</span>
                          <Camera size={14} />
                        </div>
                      </div>
                      <input
                        value={course.link || ''}
                        placeholder="Certificate Link URL"
                        onChange={(e) => {
                          const newCourses = [...courses];
                          newCourses[idx].link = e.target.value;
                          setCourses(newCourses);
                        }}
                        className="flex-1 bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => setCourses([...courses, { title: 'New Course', author: 'Unknown', status: 'In Progress', image: '', link: '' }])}
                  className="w-full py-3 mt-2 rounded-xl border border-dashed border-gray-300 dark:border-white/20 text-gray-500 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-white/40 hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sm font-semibold flex items-center justify-center gap-2"
                >
                  + Add New Course
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={handleSaveCourses} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black dark:text-white text-sm font-bold shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all">
                  <Check size={16} /> Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* ALL PROJECTS MODAL */}
      <AnimatePresence>
        {isViewingProjects && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsViewingProjects(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-3xl bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <FolderGit2 size={18} className="text-orange-500" /> All Projects
                </h3>
                <button aria-label="Close" onClick={() => setIsViewingProjects(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin grid grid-cols-1 md:grid-cols-2 gap-4">
                {projects.map((proj: any, idx: number) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setIsViewingProjects(false);
                      setSelectedProject(proj);
                    }}
                    className="bg-gray-100 dark:bg-[#111115] border border-gray-200 dark:border-white/5 p-5 rounded-2xl flex flex-col group hover:border-gray-300 dark:hover:border-white/20 transition-all cursor-pointer relative overflow-hidden"
                  >
                    {proj.image && (
                      <div className="w-full h-32 rounded-xl bg-gray-200 dark:bg-[#1A1A1D] mb-4 overflow-hidden shrink-0">
                        <img src={proj.image} alt={proj.title} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-3">
                      <div className="truncate pr-2">
                        <h3 className="font-bold text-black dark:text-white text-base truncate">{proj.title}</h3>
                        {proj.ratings && proj.ratings.length > 0 && (
                          <div className="flex items-center gap-1 mt-0.5">
                            <Star className="w-3 h-3 text-yellow-400 fill-current" />
                            <span className="text-[10px] font-bold text-gray-500">
                              {getAverageRating(proj.ratings)} ({proj.ratings.length})
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {proj.github && (
                          <a href={proj.github} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-gray-400 hover:text-black dark:hover:text-white transition-colors">
                            <Github size={16} />
                          </a>
                        )}
                        {proj.link && (
                          <a href={proj.link} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-gray-400 hover:text-orange-500 transition-colors">
                            <ExternalLink size={16} />
                          </a>
                        )}
                      </div>
                    </div>
                    <p className={`text-sm text-gray-500 mb-4 ${expandedProjects.includes(proj.title) ? '' : 'line-clamp-2'}`}>
                      {proj.desc}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-auto">
                      {(proj.tags || []).map((tag: string, tIdx: number) => (
                        <span key={tIdx} className="px-2 py-1 bg-gray-200 dark:bg-[#1A1A1D] text-gray-700 dark:text-gray-400 text-[10px] font-bold rounded-lg border border-gray-300 dark:border-white/5">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={() => setIsViewingProjects(false)} className="px-6 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-800 dark:text-gray-200 text-sm font-bold border border-gray-200 dark:border-white/10 transition-all">
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MANAGE PROJECTS MODAL */}
      <AnimatePresence>
        {isManagingProjects && (
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsManagingProjects(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-[#0F0F12] border border-gray-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <h3 className="text-lg font-bold text-black dark:text-white flex items-center gap-2">
                  <FolderGit2 size={18} className="text-orange-500" /> Manage Projects
                </h3>
                <button aria-label="Close" onClick={() => setIsManagingProjects(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-600 dark:text-gray-400 hover:text-black dark:text-white transition-colors">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 scrollbar-thin flex flex-col gap-4">
                {projects.map((proj, idx) => (
                  <div key={idx} className="flex flex-col gap-3 bg-gray-50 dark:bg-[#1A1A1D] border border-gray-200 dark:border-white/5 p-4 rounded-xl">

                    <div className="flex-1 relative flex items-center">
                      <input
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        title="Upload Project Image"
                        aria-label="Upload Project Image"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            if (file.size > 2 * 1024 * 1024) {
                              alert("Image size should be less than 2MB");
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              const newProjs = [...projects];
                              newProjs[idx].image = event.target?.result as string;
                              setProjects(newProjs);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <div className="w-full bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-gray-600 dark:text-gray-400 flex items-center justify-between pointer-events-none">
                        <span className="truncate">{proj.image ? 'Project Image Selected' : 'Upload Project Image (Max 2MB)'}</span>
                        <Camera size={14} />
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        value={proj.title}
                        placeholder="Project Title"
                        onChange={(e) => {
                          const newProjs = [...projects];
                          newProjs[idx].title = e.target.value;
                          setProjects(newProjs);
                        }}
                        className="flex-1 bg-transparent border-none text-base font-bold text-black dark:text-white focus:outline-none placeholder-gray-400"
                      />
                      <button
                        aria-label="Remove project"
                        onClick={() => {
                          const target = projects[idx];
                          if ((target as any)._id) {
                            setDeletedProjectIds(prev => [...prev, (target as any)._id]);
                          }
                          setProjects(projects.filter((_, i) => i !== idx));
                        }}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <textarea
                      value={proj.desc}
                      placeholder="Project Description..."
                      rows={2}
                      onChange={(e) => {
                        const newProjs = [...projects];
                        newProjs[idx].desc = e.target.value;
                        setProjects(newProjs);
                      }}
                      className="w-full bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-3 text-sm text-gray-600 dark:text-gray-400 focus:outline-none resize-none"
                    />

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        value={(proj.tags || []).join(', ')}
                        placeholder="Tags (comma separated)"
                        onChange={(e) => {
                          const newProjs = [...projects];
                          newProjs[idx].tags = e.target.value.split(',').map(t => t.trim()).filter(Boolean);
                          setProjects(newProjs);
                        }}
                        className="flex-1 bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="flex-1 flex items-center gap-2 bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2">
                        <Github size={14} className="text-gray-500" />
                        <input
                          value={proj.github}
                          placeholder="GitHub URL"
                          onChange={(e) => {
                            const newProjs = [...projects];
                            newProjs[idx].github = e.target.value;
                            setProjects(newProjs);
                          }}
                          className="flex-1 bg-transparent border-none text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                        />
                      </div>
                      <div className="flex-1 flex items-center gap-2 bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2">
                        <ExternalLink size={14} className="text-gray-500" />
                        <input
                          value={proj.link}
                          placeholder="Live Link URL"
                          onChange={(e) => {
                            const newProjs = [...projects];
                            newProjs[idx].link = e.target.value;
                            setProjects(newProjs);
                          }}
                          className="flex-1 bg-transparent border-none text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        <div className="flex-1 flex items-center gap-2 bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2">
                          <Camera size={14} className="text-gray-500" />
                          <input
                            value={proj.image || ''}
                            placeholder="Paste Photo URL (or upload)..."
                            onChange={(e) => {
                              const newProjs = [...projects];
                              newProjs[idx].image = e.target.value;
                              setProjects(newProjs);
                            }}
                            className="flex-1 bg-transparent border-none text-xs text-gray-600 dark:text-gray-400 focus:outline-none"
                          />
                        </div>
                        <label className="flex items-center justify-center px-4 py-2 bg-white/[0.04] border border-gray-200 dark:border-white/10 rounded-xl hover:bg-white/[0.08] hover:border-gray-300 dark:hover:border-white/20 text-gray-500 hover:text-black dark:hover:text-white transition-all text-xs font-bold cursor-pointer shrink-0">
                          Upload File
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const sizeLimit = 1 * 1024 * 1024;
                              if (file.size > sizeLimit) {
                                alert('Image size must be under 1MB to save successfully.');
                                return;
                              }
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                const newProjs = [...projects];
                                newProjs[idx].image = reader.result as string;
                                setProjects(newProjs);
                              };
                              reader.readAsDataURL(file);
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                      {proj.image && (
                        <div className="relative w-full h-24 rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 bg-black/5 mt-1">
                          <img src={proj.image} alt="Thumbnail Preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              const newProjs = [...projects];
                              newProjs[idx].image = '';
                              setProjects(newProjs);
                            }}
                            className="absolute top-1.5 right-1.5 p-1 bg-black/75 hover:bg-black text-gray-400 hover:text-white rounded-full transition-all"
                            title="Remove image"
                          >
                            <X size={10} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => setProjects([...projects, { title: 'New Project', desc: '', tags: [], link: '', github: '', image: '' }])}
                  className="w-full py-4 mt-2 rounded-xl border border-dashed border-gray-300 dark:border-white/20 text-gray-500 hover:text-black dark:hover:text-white hover:border-gray-400 dark:hover:border-white/40 hover:bg-black/5 dark:hover:bg-white/5 transition-all text-sm font-semibold flex items-center justify-center gap-2"
                >
                  + Add New Project
                </button>
              </div>

              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-[#151518]">
                <button onClick={handleSaveProjects} className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-black dark:text-white text-sm font-bold shadow-[0_0_20px_rgba(249,115,22,0.3)] transition-all">
                  <Check size={16} /> Save Projects
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedProject && (
          <div className="fixed inset-0 z-[9999999] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl overflow-y-auto" onClick={() => setSelectedProject(null)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 30 }}
              transition={{ type: "spring", duration: 0.6, bounce: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-5xl bg-[#0D0E16]/95 backdrop-blur-3xl border border-white/[0.08] rounded-[2.5rem] overflow-hidden shadow-[0_50px_100px_rgba(0,0,0,0.8),_0_0_80px_rgba(88,166,255,0.06)] flex flex-col md:flex-row max-h-[85vh]"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedProject(null)}
                className="absolute top-6 right-6 z-50 w-11 h-11 rounded-full bg-white/[0.03] hover:bg-white/[0.1] border border-white/10 flex items-center justify-center text-gray-400 hover:text-white backdrop-blur-md hover:scale-105 active:scale-95 transition-all shadow-xl"
                aria-label="Close Project Details"
                title="Close"
              >
                <X size={18} />
              </button>

              {/* Left Column: Project Details */}
              <div className="w-full md:w-[54%] p-8 md:p-10 border-b md:border-b-0 md:border-r border-white/[0.05] overflow-y-auto flex flex-col gap-6 scrollbar-thin">
                {selectedProject.image && (
                  <div className="w-full h-64 rounded-2xl overflow-hidden border border-white/[0.06] bg-[#161b22]/50 relative group shrink-0">
                    <img src={selectedProject.image} alt={selectedProject.title} className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0D0E16] via-[#0D0E16]/20 to-transparent" />
                  </div>
                )}

                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-5 h-5 text-orange-400 animate-pulse" />
                    <h2 className="text-2xl font-black text-white leading-tight tracking-tight">{selectedProject.title}</h2>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 bg-white/[0.02] border border-white/[0.06] text-gray-400 rounded-xl text-[9px] font-black uppercase tracking-wider">
                      {selectedProject.deploymentProvider || 'Source Only'}
                    </span>
                    <span className={`px-2.5 py-1 border rounded-xl text-[9px] font-black uppercase tracking-wider ${selectedProject.visibility === 'public' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-white/[0.02] border-white/5 text-gray-500'}`}>
                      {selectedProject.visibility || 'public'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-300 leading-relaxed font-medium bg-white/[0.01] border border-white/[0.03] p-5 rounded-2xl">
                  {selectedProject.desc || 'No description provided for this project.'}
                </p>

                {selectedProject.tags && selectedProject.tags.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-[9px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-1.5"><Layers size={12} className="text-orange-400" /> Technologies</h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedProject.tags.map((t: string) => (
                        <span key={t} className="px-3.5 py-2 bg-white/[0.02] border border-white/[0.06] rounded-xl text-xs font-bold text-gray-300 hover:border-orange-500/30 hover:bg-orange-500/[0.04] hover:text-orange-300 transition-all cursor-default flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 mt-auto pt-6 border-t border-white/[0.05]">
                  {selectedProject.github && (
                    <a
                      href={selectedProject.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 hover:border-orange-500/30 text-xs font-bold text-gray-300 hover:text-white rounded-xl transition-all duration-300"
                    >
                      <GitFork className="w-4 h-4 text-gray-400" />
                      <span>Repository</span>
                    </a>
                  )}
                  {selectedProject.link && (
                    <a
                      href={selectedProject.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 hover:brightness-110 text-xs font-black text-black rounded-xl hover:scale-[1.01] active:scale-95 transition-all duration-300 shadow-[0_10px_25px_rgba(255,138,0,0.2)]"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Live Site</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Right Column: Ratings & Comments */}
              <div className="w-full md:w-[46%] p-8 md:p-10 overflow-y-auto flex flex-col gap-6 bg-gradient-to-br from-[#0D0E16] via-[#0D0E16] to-orange-500/[0.02] scrollbar-thin">
                <div className="flex items-center justify-between border-b border-white/[0.05] pb-4">
                  <div>
                    <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                      <MessageSquare size={14} className="text-orange-400" /> Community Reviews
                    </h3>
                    <p className="text-[9px] text-gray-500 font-bold mt-1 uppercase tracking-wider">
                      {selectedProject.ratings?.length || 0} Total {selectedProject.ratings?.length === 1 ? 'Comment' : 'Comments'}
                    </p>
                  </div>
                  {selectedProject._id ? (
                    <div className="flex flex-col items-end">
                      <div className="flex items-center gap-1.5 bg-orange-500/10 border border-orange-500/20 px-2.5 py-1 rounded-xl text-xs font-black text-orange-400 shadow-[0_0_15px_rgba(255,138,0,0.1)]">
                        <Star className="w-3.5 h-3.5 text-orange-400 fill-current" />
                        <span className="text-xs font-black text-orange-400">{getAverageRating(selectedProject.ratings)}</span>
                      </div>
                    </div>
                  ) : (
                    <span className="text-[9px] font-bold text-gray-600 bg-white/[0.02] border border-white/5 px-2 py-1 rounded-xl">
                      Unsaved Project
                    </span>
                  )}
                </div>

                {/* Star review list (only top 5) */}
                <div className="space-y-3 flex-1 overflow-y-auto pr-1 max-h-[220px] custom-scrollbar">
                  {!selectedProject.ratings || selectedProject.ratings.length === 0 ? (
                    <div className="h-36 flex flex-col items-center justify-center gap-2 text-center bg-white/[0.01] border border-dashed border-white/10 rounded-2xl">
                      <Sparkles className="w-5 h-5 text-gray-600 animate-pulse" />
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">No reviews yet</p>
                      {user?.id && selectedProject._id && <p className="text-[10px] text-gray-600 mt-1">Be the first to share your thoughts!</p>}
                    </div>
                  ) : (
                    <>
                      {/* Sort by date newest first, slice to top 5 */}
                      {[...selectedProject.ratings]
                        .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .slice(0, 5)
                        .map((rating: any, index: number) => (
                          <div key={index} className="bg-white/[0.02] border border-white/[0.04] border-l-2 border-l-orange-500/60 rounded-2xl p-4 space-y-2 hover:bg-white/[0.04] transition-all">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                {rating.userAvatar ? (
                                  <img src={rating.userAvatar} alt={rating.username} className="w-6 h-6 rounded-full object-cover border border-white/10" />
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center text-[10px] font-black uppercase">
                                    {rating.username.charAt(0).toUpperCase()}
                                  </div>
                                )}
                                <span className="text-xs font-extrabold text-white">@{rating.username}</span>
                              </div>
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    className={`w-2.5 h-2.5 ${star <= rating.rating ? 'text-amber-400 fill-current' : 'text-gray-700'}`}
                                  />
                                ))}
                              </div>
                            </div>
                            {rating.comment && (
                              <p className="text-xs font-medium text-gray-400 pl-8 leading-relaxed">
                                {rating.comment}
                              </p>
                            )}
                          </div>
                        ))}

                      {selectedProject.ratings.length > 5 && (
                        <div className="text-center py-2 bg-white/[0.02] border border-dashed border-white/5 rounded-xl">
                          <p className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">
                            And {selectedProject.ratings.length - 5} more comments...
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Review Form (if user logged in & project is saved in db & not their own profile) */}
                {user?.id && selectedProject._id && !isOwnProfile && (
                  <form onSubmit={handleRateSubmit} className="border-t border-white/[0.05] pt-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Share Your Thoughts</span>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setUserRating(star)}
                            className="p-1 focus:outline-none transition-transform hover:scale-125"
                            title={`Rate ${star} stars`}
                            aria-label={`Rate ${star} stars`}
                          >
                            <Star
                              className={`w-4.5 h-4.5 ${star <= userRating ? 'text-amber-400 fill-current' : 'text-gray-700 hover:text-amber-400'}`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        value={userComment}
                        onChange={(e) => setUserComment(e.target.value)}
                        placeholder="Write an encouraging comment..."
                        className="w-full bg-[#101014] border border-white/[0.06] rounded-2xl px-4 py-3.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-orange-500/50 pr-20"
                        required
                      />
                      <button
                        type="submit"
                        disabled={ratingSubmitting}
                        className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-black font-black uppercase text-[9px] tracking-wider rounded-xl transition-all disabled:opacity-50"
                      >
                        {ratingSubmitting ? 'Posting...' : 'Post'}
                      </button>
                    </div>

                    {ratingError && (
                      <p className="text-[9px] font-bold text-red-400 mt-1">{ratingError}</p>
                    )}
                  </form>
                )}

                {/* Login Prompt for Guests */}
                {!user?.id && selectedProject._id && (
                  <div className="border-t border-white/[0.05] pt-5 text-center space-y-3">
                    <p className="text-xs text-gray-400 font-medium">
                      🔐 Sign in to leave a review and support this project showcase!
                    </p>
                    <button
                      type="button"
                      onClick={() => openSignIn?.()}
                      className="w-full py-3 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20 text-orange-400 text-[10px] font-black uppercase tracking-wider rounded-xl transition-all"
                    >
                      Sign In to Review
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ⚠️ REJECTED COLLEGE CORRECTION MODAL */}
      {isCollegeRejected && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#111216] border border-red-500/30 rounded-3xl p-6 md:p-8 shadow-2xl max-w-lg w-full relative overflow-hidden text-left"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-red-500/5 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/2" />
            
            {!showAddUniModal ? (
              <>
                <div className="flex items-center gap-3.5 mb-5">
                  <div className="w-12 h-12 rounded-full bg-red-500/15 border border-red-500/35 flex items-center justify-center text-red-500 shrink-0">
                    <Zap size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white leading-tight">University Verification Rejected</h3>
                    <p className="text-red-400 text-xs font-bold mt-1">Action Required</p>
                  </div>
                </div>

                <div className="bg-red-500/5 border border-red-500/10 rounded-2xl p-4 mb-6">
                  <p className="text-xs text-gray-300 leading-relaxed">
                    Your request to add <strong className="text-red-400">"{rejectedCollegeName}"</strong> was rejected by the admin. 
                    Please search and select a verified college below, or submit another request with corrected details.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5 ml-1">Select Verified College</label>
                    <input 
                      type="text"
                      placeholder="Type to search verified college..."
                      value={collegeInput}
                      onChange={(e) => {
                        setCollegeInput(e.target.value);
                        setShowCollegeDropdown(true);
                      }}
                      onFocus={() => setShowCollegeDropdown(true)}
                      onBlur={() => setTimeout(() => setShowCollegeDropdown(false), 200)}
                      className="w-full bg-[#09090B] border border-white/10 text-white text-xs rounded-xl py-3.5 px-4 focus:border-[#FF8A00] focus:outline-none transition-all placeholder-zinc-700"
                    />

                    {showCollegeDropdown && collegeInput.trim() !== '' && (
                      <div className="absolute z-[100000] w-full mt-1 bg-[#101014] border border-white/10 rounded-xl shadow-2xl max-h-48 overflow-y-auto custom-scrollbar">
                        {loadingColleges ? (
                          <div className="p-3 text-xs text-gray-400 text-center">Searching...</div>
                        ) : colleges.length > 0 ? (
                          colleges.map((college) => (
                            <button
                              key={college._id}
                              type="button"
                              onMouseDown={() => handleSaveCollege(college.name)}
                              className="w-full text-left px-4 py-3 text-xs text-white hover:bg-white/5 transition-all truncate border-b border-white/5 last:border-0 flex items-center justify-between"
                            >
                              <span>{college.name}</span>
                              <Check size={12} className="text-blue-400" />
                            </button>
                          ))
                        ) : (
                          <div className="p-3 text-center">
                            <p className="text-xs text-gray-400 mb-2">No matching college found.</p>
                            <button
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setShowAddUniModal(true);
                                setShowCollegeDropdown(false);
                              }}
                              className="text-xs font-bold text-[#FF8A00] hover:underline"
                            >
                              Request to add it
                            </button>
                          </div>
                        )}
                        {colleges.length > 0 && !loadingColleges && (
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setShowAddUniModal(true);
                              setShowCollegeDropdown(false);
                            }}
                            className="w-full p-3 text-xs font-bold text-[#FF8A00] hover:bg-white/5 border-t border-white/5 transition-colors flex justify-center items-center gap-1"
                          >
                            Can't find yours? Add it
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              // Add University Request Form
              <form onSubmit={handleRequestUniversity} className="space-y-4">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-12 h-12 rounded-full bg-[#FF8A00]/10 border border-[#FF8A00]/25 flex items-center justify-center text-[#FF8A00] shrink-0">
                    <Rocket size={24} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white leading-tight">Request New Institution</h3>
                    <p className="text-[#FF8A00] text-xs font-bold mt-1">Pending Approval Flow</p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 ml-1">University Name *</label>
                    <input 
                      type="text" required
                      placeholder="e.g. Stanford University"
                      value={reqUniName}
                      onChange={e => setReqUniName(e.target.value)}
                      className="w-full bg-[#09090B] border border-white/10 text-white text-xs rounded-xl py-3 px-4 focus:border-[#FF8A00] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 ml-1">City</label>
                      <input 
                        type="text"
                        placeholder="e.g. Stanford"
                        value={reqCity}
                        onChange={e => setReqCity(e.target.value)}
                        className="w-full bg-[#09090B] border border-white/10 text-white text-xs rounded-xl py-3 px-4 focus:border-[#FF8A00] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 ml-1">State</label>
                      <input 
                        type="text"
                        placeholder="e.g. California"
                        value={reqState}
                        onChange={e => setReqState(e.target.value)}
                        className="w-full bg-[#09090B] border border-white/10 text-white text-xs rounded-xl py-3 px-4 focus:border-[#FF8A00] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1 ml-1">Country</label>
                    <input 
                      type="text"
                      placeholder="e.g. United States"
                      value={reqCountry}
                      onChange={e => setReqCountry(e.target.value)}
                      className="w-full bg-[#09090B] border border-white/10 text-white text-xs rounded-xl py-3 px-4 focus:border-[#FF8A00] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-4 border-t border-white/5">
                  <button 
                    type="button" 
                    onClick={() => setShowAddUniModal(false)}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-white py-3 rounded-xl text-xs font-bold transition-all"
                  >
                    Back to Search
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmittingRequest}
                    className="flex-1 bg-[#FF8A00] hover:bg-orange-500 disabled:opacity-50 text-black font-black uppercase py-3 rounded-xl text-xs transition-all shadow-[0_4px_15px_rgba(255,138,0,0.3)]"
                  >
                    {isSubmittingRequest ? "Submitting..." : "Submit Request"}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </div>
      )}
      
      <AddUniversityModal 
        isOpen={isAddingNewUni} 
        onClose={() => setIsAddingNewUni(false)}
        initialName={collegeInput}
        onSuccess={(name) => {
          setCollegeInput(name);
          setIsAddingNewUni(false);
          setShowCollegeDropdown(false);
        }}
      />
    </div>
  );
}
