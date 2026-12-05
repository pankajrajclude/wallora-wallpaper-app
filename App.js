import React, { useMemo, useState, useEffect } from "react";
import {
  View, Text, StyleSheet, FlatList, Image, TouchableOpacity, TextInput,
  Modal, StatusBar, SafeAreaView, ActivityIndicator, Alert, ScrollView,
  Dimensions
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system/legacy";
import mobileAds, { BannerAd, BannerAdSize, InterstitialAd, AdEventType, TestIds } from "react-native-google-mobile-ads";

const WIDTH = Dimensions.get("window").width;
const GAP = 12;
const MOBILE_CARD_WIDTH = (WIDTH - 40 - GAP) / 2;
const PC_CARD_WIDTH = WIDTH - 40;

// Helper: Thumbnail ke liye fast URL aur Download/Preview ke liye Ultra-HD 4K URL
const getThumbUrl = (base, device) =>
  device === "PC" ? `${base}?auto=format&fit=crop&w=1000&q=80` : `${base}?auto=format&fit=crop&w=650&q=80`;

const get4KUrl = (base, device) =>
  device === "PC" ? `${base}?auto=format&fit=crop&w=3840&q=100` : `${base}?auto=format&fit=crop&w=2160&q=100`;

const WALLPAPERS = [
  // MOBILE WALLPAPERS (Vertical Portrait 4K)
  {id:"m1", device:"Mobile", title:"Misty Alpine Peaks", category:"Nature", base:"https://images.unsplash.com/photo-1464822759023-fed622ff2c3b", color:"#2C3E50"},
  {id:"m2", device:"Mobile", title:"Pure Pitch AMOLED", category:"4K AMOLED", base:"https://images.unsplash.com/photo-1518709268805-4e9042af9f23", color:"#0A0A0F"},
  {id:"m3", device:"Mobile", title:"Neon Tokyo Rain", category:"Cyberpunk", base:"https://images.unsplash.com/photo-1519608487953-e999c86e7455", color:"#1B263B"},
  {id:"m4", device:"Mobile", title:"Porsche GT3 Dark", category:"Cars", base:"https://images.unsplash.com/photo-1503376780353-7e6692767b70", color:"#1E2129"},
  {id:"m5", device:"Mobile", title:"Deep Nebula Galaxy", category:"Space", base:"https://images.unsplash.com/photo-1462331940025-496dfbfc7564", color:"#19162B"},
  {id:"m6", device:"Mobile", title:"Cafe Racer Night", category:"Bikes", base:"https://images.unsplash.com/photo-1558981806-ec527fa84c39", color:"#2D241E"},
  {id:"m7", device:"Mobile", title:"Cyber Samurai Glow", category:"Anime", base:"https://images.unsplash.com/photo-1578632767115-351597cf2477", color:"#2A1B3D"},
  {id:"m8", device:"Mobile", title:"RGB Battle Station", category:"Gaming", base:"https://images.unsplash.com/photo-1542751371-adc38448a05e", color:"#1A1829"},
  {id:"m9", device:"Mobile", title:"Majestic Snow Lion", category:"Animals", base:"https://images.unsplash.com/photo-1546182990-dffeafbe841d", color:"#2F3629"},
  {id:"m10", device:"Mobile", title:"Obsidian Waves", category:"Minimal", base:"https://images.unsplash.com/photo-1550859492-d5da9d8e45f3", color:"#23202E"},
  {id:"m11", device:"Mobile", title:"Golden Sahara Dunes", category:"Nature", base:"https://images.unsplash.com/photo-1509316785289-025f5b846b35", color:"#5C432B"},
  {id:"m12", device:"Mobile", title:"Modern Brutalism", category:"Architecture", base:"https://images.unsplash.com/photo-1513694203232-719a280e022f", color:"#2A2D34"},

  // PC / DESKTOP WALLPAPERS (Ultra-Wide 4K Landscape)
  {id:"p1", device:"PC", title:"4K Aurora Borealis", category:"Nature", base:"https://images.unsplash.com/photo-1531366936337-7c912a4589a7", color:"#132A2E"},
  {id:"p2", device:"PC", title:"Cyberpunk Megacity 4K", category:"Cyberpunk", base:"https://images.unsplash.com/photo-1515630278258-407f66498911", color:"#1C1630"},
  {id:"p3", device:"PC", title:"Lamborghini Aventador UHD", category:"Cars", base:"https://images.unsplash.com/photo-1492144534655-ae79c964c9d7", color:"#252830"},
  {id:"p4", device:"PC", title:"Andromeda Starfield 4K", category:"Space", base:"https://images.unsplash.com/photo-1419242902214-272b3f66ee7a", color:"#101426"},
  {id:"p5", device:"PC", title:"Dark AMOLED Geometry", category:"4K AMOLED", base:"https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe", color:"#0E0E14"},
  {id:"p6", device:"PC", title:"Esports Arena Setup", category:"Gaming", base:"https://images.unsplash.com/photo-1538481199705-c710c4e965fc", color:"#1A1C2C"},
  {id:"p7", device:"PC", title:"Emerald Pine Valley", category:"Nature", base:"https://images.unsplash.com/photo-1448375240586-882707db888b", color:"#1E2E22"},
  {id:"p8", device:"PC", title:"Minimalist Silk Flow", category:"Abstract", base:"https://images.unsplash.com/photo-1557672172-298e090bd0f1", color:"#2C2233"}
];

const CATEGORIES = [
  "All", "4K AMOLED", "Nature", "Anime", "Cars", "Bikes",
  "Gaming", "Space", "Cyberpunk", "Animals", "Minimal", "Abstract", "Architecture"
];

const BANNER_ID = __DEV__ ? TestIds.BANNER : "ca-app-pub-1327116228460366/4572906928";
const INTERSTITIAL_ID = __DEV__ ? TestIds.INTERSTITIAL : "ca-app-pub-1327116228460366/5858068435";
const interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_ID, {
  requestNonPersonalizedAdsOnly: true
});

export default function App() {
  const [deviceType, setDeviceType] = useState("Mobile"); // "Mobile" | "PC"
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [favorites, setFavorites] = useState([]);
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("Explore");
  const [saving, setSaving] = useState(false);
  const [imgLoading, setImgLoading] = useState(false);
  const [interstitialReady, setInterstitialReady] = useState(false);
  const [previewCloseCount, setPreviewCloseCount] = useState(0);

  useEffect(() => {
    mobileAds().initialize().catch(() => {});
    const loaded = interstitial.addAdEventListener(AdEventType.LOADED, () => setInterstitialReady(true));
    const closed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      setInterstitialReady(false);
      interstitial.load();
    });
    interstitial.load();
    return () => {
      loaded();
      closed();
    };
  }, []);

  const closePreview = () => {
    setSelected(null);
    const nextCount = previewCloseCount + 1;
    setPreviewCloseCount(nextCount);
    if (nextCount % 4 === 0 && interstitialReady) {
      setInterstitialReady(false);
      interstitial.show().catch(() => interstitial.load());
    }
  };

  const visible = useMemo(() => {
    let list = tab === "Favorites"
      ? WALLPAPERS.filter(w => favorites.includes(w.id))
      : WALLPAPERS.filter(w => w.device === deviceType);
    if (category !== "All" && tab !== "Favorites") {
      list = list.filter(w => w.category === category);
    }
    if (query.trim()) {
      list = list.filter(w => (w.title + " " + w.category + " " + w.device).toLowerCase().includes(query.toLowerCase()));
    }
    return list;
  }, [deviceType, category, query, tab, favorites]);

  const toggleFavorite = (id) => setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);

  const saveWallpaper = async (wallpaper) => {
    try {
      setSaving(true);
      const permission = await MediaLibrary.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Please allow photo access to save 4K wallpapers.");
        return;
      }
      const ultraHdUrl = get4KUrl(wallpaper.base, wallpaper.device);
      const fileUri = FileSystem.cacheDirectory + `wallora-4k-${wallpaper.id}.jpg`;
      const downloaded = await FileSystem.downloadAsync(ultraHdUrl, fileUri);
      await MediaLibrary.saveToLibraryAsync(downloaded.uri);
      Alert.alert("4K Wallpaper Saved!", `Original Ultra-HD (${wallpaper.device === "PC" ? "3840px 4K" : "2160px UHD"}) saved to Gallery.`);
    } catch (e) {
      Alert.alert("Unable to save", "Please check your internet connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const isPC = tab === "Explore" && deviceType === "PC";

  const renderWallpaper = ({ item }) => {
    const itemIsPC = item.device === "PC";
    return (
      <TouchableOpacity
        activeOpacity={0.88}
        style={[
          styles.wallCard,
          itemIsPC ? styles.pcCard : styles.mobileCard,
          { backgroundColor: item.color || "#242635" }
        ]}
        onPress={() => {
          setImgLoading(true);
          setSelected(item);
        }}
      >
        <Image source={{ uri: getThumbUrl(item.base, item.device) }} style={styles.wallImage} resizeMode="cover" />
        <View style={styles.badge4k}>
          <Text style={styles.badge4kText}>{itemIsPC ? "PC • 4K" : "4K UHD"}</Text>
        </View>
        <TouchableOpacity style={styles.heart} onPress={() => toggleFavorite(item.id)}>
          <Text style={styles.heartText}>{favorites.includes(item.id) ? "♥" : "♡"}</Text>
        </TouchableOpacity>
        <View style={styles.cardShade}>
          <Text style={styles.wallTitle} numberOfLines={1}>{item.title}</Text>
          <Text style={styles.wallCategory}>{item.category}</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="light" />
      <StatusBar barStyle="light-content" backgroundColor="#10111A" />

      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>WALLORA<Text style={styles.brandDot}>.</Text></Text>
          <Text style={styles.tagline}>Ultra-HD 4K Mobile & Desktop Wallpapers</Text>
        </View>
        <View style={styles.proPill}><Text style={styles.proText}>ULTRA 4K</Text></View>
      </View>

      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search 4K wallpapers..." placeholderTextColor="#77798A" style={styles.search} />
        {!!query && <TouchableOpacity onPress={() => setQuery("")}><Text style={styles.clear}>×</Text></TouchableOpacity>}
      </View>

      {/* Main Navigation + Device Selector */}
      <View style={styles.topControls}>
        <View style={styles.tabs}>
          {["Explore", "Favorites"].map(t => (
            <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.activeTab]}>
              <Text style={[styles.tabText, tab === t && styles.activeTabText]}>{t === "Favorites" ? "♥ Favorites" : "✦ Explore"}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === "Explore" && (
          <View style={styles.deviceSwitch}>
            {["Mobile", "PC"].map(d => (
              <TouchableOpacity
                key={d}
                onPress={() => setDeviceType(d)}
                style={[styles.deviceBtn, deviceType === d && styles.deviceBtnActive]}
              >
                <Text style={[styles.deviceBtnText, deviceType === d && styles.deviceBtnTextActive]}>
                  {d === "Mobile" ? "📱 Mobile" : "💻 PC 4K"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {tab === "Explore" && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {CATEGORIES.map(c => (
            <TouchableOpacity key={c} onPress={() => setCategory(c)} style={[styles.categoryChip, category === c && styles.categorySelected]}>
              <Text style={[styles.categoryText, category === c && styles.categoryTextSelected]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>
          {tab === "Favorites" ? "Your 4K Collection" : `${deviceType} 4K Wallpapers`}
        </Text>
        <Text style={styles.count}>{visible.length} wallpapers</Text>
      </View>

      <FlatList
        key={isPC ? "PC_LIST" : "MOBILE_GRID"}
        data={visible}
        keyExtractor={item => item.id}
        renderItem={renderWallpaper}
        numColumns={isPC ? 1 : 2}
        columnWrapperStyle={isPC ? undefined : { gap: GAP }}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyTitle}>No wallpapers found</Text><Text style={styles.emptyText}>Try switching category or Mobile/PC tab.</Text></View>}
      />

      <View style={styles.adContainer}>
        <Text style={styles.adLabel}>ADVERTISEMENT</Text>
        <BannerAd unitId={BANNER_ID} size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER} requestOptions={{requestNonPersonalizedAdsOnly:true}} />
      </View>

      <Modal visible={!!selected} animationType="fade" onRequestClose={closePreview}>
        {selected && (
          <View style={[styles.preview, { backgroundColor: selected.color || "#10111A" }]}>
            <Image
              source={{ uri: get4KUrl(selected.base, selected.device) }}
              style={StyleSheet.absoluteFillObject}
              resizeMode={selected.device === "PC" ? "contain" : "cover"}
              onLoadEnd={() => setImgLoading(false)}
            />
            {imgLoading && (
              <View style={styles.loaderOverlay}>
                <ActivityIndicator size="large" color="#D7B879" />
                <Text style={styles.loadingText}>Loading Full 4K Quality...</Text>
              </View>
            )}
            <View style={styles.previewOverlay} />
            <SafeAreaView style={styles.previewTop}>
              <TouchableOpacity style={styles.closeBtn} onPress={closePreview}><Text style={styles.closeText}>×</Text></TouchableOpacity>
              <TouchableOpacity style={styles.closeBtn} onPress={() => toggleFavorite(selected.id)}><Text style={styles.closeText}>{favorites.includes(selected.id) ? "♥" : "♡"}</Text></TouchableOpacity>
            </SafeAreaView>
            <View style={styles.previewBottom}>
              <Text style={styles.previewCategory}>
                {selected.device.toUpperCase()} • {selected.category.toUpperCase()} • {selected.device === "PC" ? "3840×2160 4K" : "2160p UHD"}
              </Text>
              <Text style={styles.previewTitle}>{selected.title}</Text>
              <TouchableOpacity disabled={saving} style={styles.downloadBtn} onPress={() => saveWallpaper(selected)}>
                {saving ? <ActivityIndicator color="#10111A" /> : <Text style={styles.downloadText}>↓   DOWNLOAD ORIGINAL 4K</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#10111A"},
  header:{paddingHorizontal:20,paddingTop:12,paddingBottom:14,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  brand:{fontSize:27,fontWeight:"900",letterSpacing:2.5,color:"#F6F3ED"},
  brandDot:{color:"#D7B879"},
  tagline:{fontSize:11,color:"#8D8E9C",letterSpacing:.3,marginTop:3},
  proPill:{borderWidth:1,borderColor:"#8F7449",paddingHorizontal:12,paddingVertical:6,borderRadius:20},
  proText:{color:"#D7B879",fontSize:10,fontWeight:"800",letterSpacing:1},
  searchWrap:{marginHorizontal:20,backgroundColor:"#1B1D29",borderRadius:14,height:46,flexDirection:"row",alignItems:"center",paddingHorizontal:14},
  searchIcon:{fontSize:23,color:"#A9AABC",marginRight:8},
  search:{flex:1,color:"#F6F3ED",fontSize:14},
  clear:{fontSize:22,color:"#A9AABC",paddingHorizontal:5},
  topControls:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginHorizontal:20,marginTop:14,borderBottomWidth:1,borderBottomColor:"#292B38"},
  tabs:{flexDirection:"row"},
  tab:{paddingVertical:11,marginRight:18,borderBottomWidth:2,borderBottomColor:"transparent"},
  activeTab:{borderBottomColor:"#D7B879"},
  tabText:{color:"#858797",fontWeight:"600",fontSize:13},
  activeTabText:{color:"#F6F3ED"},
  deviceSwitch:{flexDirection:"row",backgroundColor:"#1B1D29",borderRadius:20,padding:3,marginBottom:4},
  deviceBtn:{paddingHorizontal:10,paddingVertical:5,borderRadius:16},
  deviceBtnActive:{backgroundColor:"#D7B879"},
  deviceBtnText:{color:"#A7A8B4",fontSize:11,fontWeight:"700"},
  deviceBtnTextActive:{color:"#171821"},
  categoryRow:{paddingHorizontal:20,paddingTop:12,paddingBottom:6,gap:8},
  categoryChip:{paddingHorizontal:14,paddingVertical:8,borderRadius:20,backgroundColor:"#1B1D29"},
  categorySelected:{backgroundColor:"#D7B879"},
  categoryText:{color:"#A7A8B4",fontSize:12,fontWeight:"600"},
  categoryTextSelected:{color:"#171821"},
  sectionHead:{paddingHorizontal:20,paddingTop:12,paddingBottom:10,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  sectionTitle:{fontSize:16,color:"#F6F3ED",fontWeight:"800"},
  count:{fontSize:11,color:"#888A99"},
  grid:{paddingHorizontal:20,paddingBottom:14,gap:12},
  wallCard:{borderRadius:16,overflow:"hidden",backgroundColor:"#242635"},
  mobileCard:{width:MOBILE_CARD_WIDTH,height:240},
  pcCard:{width:PC_CARD_WIDTH,height:190},
  wallImage:{width:"100%",height:"100%"},
  badge4k:{position:"absolute",left:10,top:10,backgroundColor:"rgba(16,17,26,.78)",paddingHorizontal:8,paddingVertical:4,borderRadius:8,borderWidth:1,borderColor:"rgba(215,184,121,.45)"},
  badge4kText:{color:"#D7B879",fontSize:9,fontWeight:"800",letterSpacing:.6},
  heart:{position:"absolute",right:10,top:10,width:34,height:34,borderRadius:17,backgroundColor:"rgba(12,13,20,.65)",alignItems:"center",justifyContent:"center"},
  heartText:{fontSize:19,color:"#F6F3ED"},
  cardShade:{position:"absolute",left:0,right:0,bottom:0,padding:12,backgroundColor:"rgba(8,9,15,.62)"},
  wallTitle:{color:"#FFFFFF",fontSize:13,fontWeight:"800"},
  wallCategory:{color:"#D7B879",fontSize:10,marginTop:2,fontWeight:"600"},
  empty:{alignItems:"center",padding:40},
  emptyTitle:{color:"#F6F3ED",fontSize:17,fontWeight:"700"},
  emptyText:{color:"#858797",fontSize:12,textAlign:"center",marginTop:7,lineHeight:18},
  adContainer:{alignItems:"center",backgroundColor:"#10111A",paddingTop:3,paddingBottom:2,borderTopWidth:1,borderTopColor:"#252735"},
  adLabel:{fontSize:8,color:"#555766",letterSpacing:1,marginBottom:2},
  preview:{flex:1,backgroundColor:"#10111A",justifyContent:"space-between"},
  loaderOverlay:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(16,17,26,.65)",alignItems:"center",justifyContent:"center"},
  loadingText:{color:"#D7B879",fontSize:12,fontWeight:"700",marginTop:10},
  previewOverlay:{...StyleSheet.absoluteFillObject,backgroundColor:"rgba(5,6,12,.15)"},
  previewTop:{paddingHorizontal:20,paddingTop:10,flexDirection:"row",justifyContent:"space-between"},
  closeBtn:{width:42,height:42,borderRadius:21,backgroundColor:"rgba(10,11,18,.7)",alignItems:"center",justifyContent:"center"},
  closeText:{fontSize:25,color:"#FFFFFF"},
  previewBottom:{padding:24,paddingBottom:34,backgroundColor:"rgba(9,10,17,.78)"},
  previewCategory:{fontSize:10,color:"#D7B879",fontWeight:"800",letterSpacing:1.2},
  previewTitle:{fontSize:26,color:"#FFFFFF",fontWeight:"900",marginTop:6,marginBottom:18},
  downloadBtn:{backgroundColor:"#D7B879",height:54,borderRadius:15,alignItems:"center",justifyContent:"center"},
  downloadText:{color:"#171821",fontWeight:"900",fontSize:13,letterSpacing:.7}
});
