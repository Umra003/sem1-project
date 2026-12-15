
import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

const DashboardScreen = ({ onLogout }) => {

  const menuItems = [
    ['▦', 'Dashboard'],
    ['☑', 'Tasks'],
    ['♧', 'Study Tracker'],
    ['▣', 'Expenses'],
    ['▤', 'Notes'],
    ['◎', 'Goals'],
    ['▦', 'Calendar'],
    ['♧', 'Reminders'],
    ['⚙', 'Settings'],
  ];

  const summaryCards = [
    {
      icon: '☑',
      title: 'Total Tasks',
      value: '24',
      description: 'Across all priorities',
      color: '#F0E8FC',
      iconColor: '#7046B5',
    },
    {
      icon: '✓',
      title: 'Completed Tasks',
      value: '15',
      description: '63% completion rate',
      color: '#E1F5ED',
      iconColor: '#21845F',
    },
    {
      icon: '◷',
      title: 'Study Hours',
      value: '12.5 h',
      description: 'Total focused time',
      color: '#E6F0FD',
      iconColor: '#3976B8',
    },
    {
      icon: '▣',
      title: 'Total Expenses',
      value: '₹8,450',
      description: 'Across all categories',
      color: '#FBE8F0',
      iconColor: '#AE426F',
    },
    {
      icon: '◎',
      title: 'Active Goals',
      value: '3',
      description: 'Working toward targets',
      color: '#FFF1D9',
      iconColor: '#B47A26',
    },
  ];

  const weeklyData = [2, 1, 3, 2, 1, 3, 2];

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <View style={styles.appContainer}>

      {/* SIDEBAR */}
      <View style={styles.sidebar}>

        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Text style={styles.brandIconText}>✦</Text>
          </View>
          <Text style={styles.brandName}>LifeSync</Text>
        </View>

        <Text style={styles.menuHeading}>WORKSPACE</Text>

        <ScrollView showsVerticalScrollIndicator={false}>
          {menuItems.map((item, index) => (
            <TouchableOpacity
              key={item[1]}
              style={[
                styles.menuItem,
                index === 0 && styles.activeMenuItem,
              ]}
            >
              <Text style={[
                styles.menuIcon,
                index === 0 && styles.activeMenuText,
              ]}>
                {item[0]}
              </Text>

              <Text style={[
                styles.menuText,
                index === 0 && styles.activeMenuText,
              ]}>
                {item[1]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <TouchableOpacity style={styles.profile} onPress={onLogout}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>US</Text>
          </View>

          <View>
            <Text style={styles.profileName}>My Account</Text>
            <Text style={styles.profileSub}>Personal workspace</Text>
            <Text style={styles.logoutText}>Log out</Text>
          </View>
        </TouchableOpacity>

      </View>

      {/* MAIN CONTENT */}
      <ScrollView
        style={styles.main}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >

        {/* TOP HEADER */}
        <View style={styles.topHeader}>
          <Text style={styles.breadcrumb}>
            Workspace / <Text style={{ fontWeight: 'bold' }}>Dashboard</Text>
          </Text>

          <View style={styles.topRight}>
            <Text style={styles.searchText}>⌕  Search anything...</Text>
            <Text style={styles.dateText}>▦  12 Dec 2026</Text>
            <Text style={styles.notification}>♧</Text>
            <View style={styles.smallAvatar}>
              <Text style={styles.avatarText}>US</Text>
            </View>
          </View>
        </View>

        {/* WELCOME BANNER */}
        <View style={styles.banner}>
          <Text style={styles.bannerEyebrow}>
            ✦ YOUR PERSONAL WORKSPACE
          </Text>

          <Text style={styles.bannerTitle}>
            Good Morning, User!
          </Text>

          <Text style={styles.bannerDescription}>
            Here's what's happening in your digital life today.
          </Text>

          <Text style={styles.bannerDecoration}>✦</Text>
        </View>

        {/* QUICK ACTIONS */}
        <View style={styles.quickActions}>
          <Text style={styles.quickTitle}>Quick actions</Text>

          <TouchableOpacity style={styles.primaryAction}>
            <Text style={styles.primaryActionText}>＋ Add Task</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryAction}>
            <Text style={styles.secondaryActionText}>▤ Add Note</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryAction}>
            <Text style={styles.secondaryActionText}>▣ Add Expense</Text>
          </TouchableOpacity>
        </View>

        {/* SUMMARY CARDS */}
        <View style={styles.cardsContainer}>
          {summaryCards.map((card) => (
            <View style={styles.summaryCard} key={card.title}>

              <View style={[
                styles.cardIcon,
                { backgroundColor: card.color },
              ]}>
                <Text style={[
                  styles.cardIconText,
                  { color: card.iconColor },
                ]}>
                  {card.icon}
                </Text>
              </View>

              <Text style={styles.cardTitle}>{card.title}</Text>
              <Text style={styles.cardValue}>{card.value}</Text>
              <Text style={styles.cardDescription}>
                {card.description}
              </Text>

            </View>
          ))}
        </View>

        {/* ANALYTICS */}
        <View style={styles.analyticsContainer}>

          {/* WEEKLY PRODUCTIVITY */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Weekly Productivity</Text>

            <Text style={styles.chartDescription}>
              A look at your study time and completed tasks.
            </Text>

            <View style={styles.barChart}>
              {weeklyData.map((value, index) => (
                <View style={styles.barColumn} key={days[index]}>
                  <View style={styles.barArea}>
                    <View
                      style={[
                        styles.bar,
                        { height: value * 35 },
                      ]}
                    />
                  </View>

                  <Text style={styles.barLabel}>{days[index]}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* EXPENSE OVERVIEW */}
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Expense Overview</Text>

            <Text style={styles.chartDescription}>
              Spending by category
            </Text>

            <View style={styles.expenseChart}>
              <View style={styles.expenseRing}>
                <View style={styles.expenseCenter}>
                  <Text style={styles.expenseSmall}>
                    Total expenses
                  </Text>
                  <Text style={styles.expenseAmount}>₹8,450</Text>
                </View>
              </View>
            </View>

            <View style={styles.legend}>
              <Text style={styles.legendText}>● Food</Text>
              <Text style={styles.legendText}>● Travel</Text>
              <Text style={styles.legendText}>● Shopping</Text>
            </View>
          </View>

        </View>

        <Text style={styles.footer}>
          LifeSync • Your Personal Digital Life Dashboard
        </Text>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({

  appContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F8F7FC',
  },

  sidebar: {
    width: 220,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingTop: 24,
    borderRightWidth: 1,
    borderRightColor: '#EEEEF3',
  },

  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 38,
  },

  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#7046B5',
    alignItems: 'center',
    justifyContent: 'center',
  },

  brandIconText: {
    color: '#FFFFFF',
    fontSize: 25,
  },

  brandName: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#211B35',
    marginLeft: 10,
  },

  menuHeading: {
    color: '#777087',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
    marginBottom: 15,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 5,
  },

  activeMenuItem: {
    backgroundColor: '#EEE7FA',
  },

  menuIcon: {
    fontSize: 19,
    color: '#716B7F',
    width: 30,
  },

  menuText: {
    fontSize: 14,
    color: '#5D576A',
    fontWeight: '500',
  },

  activeMenuText: {
    color: '#7046B5',
    fontWeight: 'bold',
  },

  profile: {
    borderTopWidth: 1,
    borderTopColor: '#EEEEF3',
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  avatar: {
    backgroundColor: '#EEE7FA',
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarText: {
    color: '#7046B5',
    fontWeight: 'bold',
  },

  profileName: {
    fontWeight: 'bold',
    color: '#29233A',
  },

  profileSub: {
    color: '#817A8D',
    fontSize: 11,
    marginTop: 3,
  },

  logoutText: {
    color: '#7046B5',
    fontSize: 12,
    marginTop: 5,
  },

  main: {
    flex: 1,
  },

  mainContent: {
    paddingHorizontal: 30,
    paddingBottom: 35,
  },

  topHeader: {
    minHeight: 76,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
  },

  breadcrumb: {
    color: '#817A8D',
    fontSize: 14,
  },

  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    flexWrap: 'wrap',
  },

  searchText: {
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 10,
    color: '#817A8D',
    borderWidth: 1,
    borderColor: '#EEEEF3',
  },

  dateText: {
    color: '#625B70',
    fontSize: 13,
  },

  notification: {
    color: '#7046B5',
    fontSize: 22,
  },

  smallAvatar: {
    backgroundColor: '#EEE7FA',
    height: 38,
    width: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },

  banner: {
    backgroundColor: '#5C35AD',
    padding: 32,
    borderRadius: 18,
    marginBottom: 22,
    overflow: 'hidden',
  },

  bannerEyebrow: {
    color: '#E7D9FF',
    fontSize: 13,
    fontWeight: 'bold',
    letterSpacing: 1,
  },

  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 15,
  },

  bannerDescription: {
    color: '#F0E9FF',
    fontSize: 15,
    marginTop: 10,
  },

  bannerDecoration: {
    position: 'absolute',
    right: 45,
    top: 35,
    fontSize: 65,
    color: '#C9AFFF',
  },

  quickActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 22,
  },

  quickTitle: {
    fontWeight: 'bold',
    color: '#29233A',
    fontSize: 15,
    marginRight: 5,
  },

  primaryAction: {
    backgroundColor: '#7046C5',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  secondaryAction: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E5EF',
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  secondaryActionText: {
    color: '#39334A',
    fontWeight: '600',
  },

  cardsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginBottom: 22,
  },

  summaryCard: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 145,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EEEAF3',
  },

  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  cardIconText: {
    fontSize: 21,
    fontWeight: 'bold',
  },

  cardTitle: {
    fontSize: 13,
    color: '#706A7E',
  },

  cardValue: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#211B35',
    marginTop: 5,
  },

  cardDescription: {
    fontSize: 12,
    color: '#817A8D',
    marginTop: 8,
  },

  analyticsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },

  chartCard: {
    flexGrow: 1,
    flexBasis: 300,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#EEEAF3',
    minHeight: 290,
  },

  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#29233A',
  },

  chartDescription: {
    color: '#817A8D',
    fontSize: 13,
    marginTop: 7,
  },

  barChart: {
    height: 175,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    marginTop: 20,
  },

  barColumn: {
    alignItems: 'center',
    flex: 1,
  },

  barArea: {
    height: 145,
    justifyContent: 'flex-end',
  },

  bar: {
    width: 18,
    backgroundColor: '#8057D5',
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },

  barLabel: {
    fontSize: 11,
    color: '#817A8D',
    marginTop: 8,
  },

  expenseChart: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },

  expenseRing: {
    width: 155,
    height: 155,
    borderRadius: 80,
    borderWidth: 19,
    borderColor: '#8057D5',
    borderTopColor: '#B69BEA',
    borderRightColor: '#D6C4F5',
    borderBottomColor: '#8DB8ED',
    justifyContent: 'center',
    alignItems: 'center',
  },

  expenseCenter: {
    alignItems: 'center',
  },

  expenseSmall: {
    fontSize: 11,
    color: '#817A8D',
  },

  expenseAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#29233A',
    marginTop: 5,
  },

  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 15,
    marginTop: 17,
    flexWrap: 'wrap',
  },

  legendText: {
    color: '#716B7F',
    fontSize: 11,
  },

  footer: {
    textAlign: 'center',
    color: '#9991A5',
    fontSize: 12,
    marginTop: 30,
  },

});

export default DashboardScreen;
