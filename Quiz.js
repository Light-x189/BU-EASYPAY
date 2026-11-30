function getMonthName(){
     const months=["January", "February","March","April","May","June","July","August","September","October","November","December"];
     if(month >=1 && month <=12 ){
        return months[month -1];
     }else{
     return "invalid month";
    }
}
console.log(getMonthName(1));
console.log(getMonthName(12));
console.log(getMonthName(5));
console.log(getMonthName(0));
console.log(getMonthName(13));


module.exports = getMonthName;
